"""Survival events (duration, event indicator, entry covariates) for every
(scope x death definition x exclude-migrations x exclude-stables) variant.

Universe tier (keyless-capable): scope "all", death "hard"; entry = CMC listing date
(date_added), exit = last data point of coins that went inactive/untracked.
Snapshots tier (keyed backfill): scopes top100/top500/all from weekly snapshots, death
definitions hard / rank (52-week league exit) / economic (-95% with no 2x recovery in 52 weeks),
right-censored at T_freeze (hard) or T_freeze - 52 weeks (rank, economic).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np
import pandas as pd

from ..config import (
    ECON_CONFIRM_WEEKS,
    ECON_DRAWDOWN,
    ECON_RECOVERY_MULT,
    ENTRY_PERSISTENCE_WEEKS,
    EUPHORIA_C,
    FREEZE_DATE,
    RANK_EXIT_CONFIRM_WEEKS,
    WINTER_C,
)

PLATFORMS = ["Ethereum", "BNB", "Solana", "Base", "Other"]  # reference group: Native
# infinite_supply is deliberately absent: CMC keeps the flag up to date only for live listings (it is
# False for ~99.8% of dead coins in every vintage, even with max_supply null), so it would leak the
# outcome into the model. See docs/api-feedback.md A9.
UNIVERSE_COVARIATES = ["is_token", "is_mineable", "boom_birth", "lull_birth"] + [f"platform_{p}" for p in PLATFORMS]
SNAPSHOT_COVARIATES = [
    "log_entry_rank", "is_token", "is_mineable", "birth_euphoria", "birth_winter",
    "log_pairs_entry", "log_turnover_entry",
] + [f"platform_{p}" for p in PLATFORMS]


def variant_key(scope: str, death_def: str, excl_mig: bool, excl_stables: bool) -> str:
    return f"{scope}|{death_def}|m{int(excl_mig)}|s{int(excl_stables)}"


@dataclass
class EventSet:
    key: str
    scope: str
    death_def: str
    exclude_migrations: bool
    exclude_stables: bool
    df: pd.DataFrame  # cmc_id, entry_date, exit_date, duration, event, covariates...
    dropped: dict


def _years(a: date, b: date) -> float:
    return max(1, (b - a).days) / 365.25


def _one_hot_platform(df: pd.DataFrame) -> pd.DataFrame:
    for p in PLATFORMS:
        df[f"platform_{p}"] = (df.platform_group == p).astype(int)
    return df


# --------------------------------------------------------------------- universe
def universe_events(coins: pd.DataFrame, excl_mig: bool, excl_stables: bool, freeze: date = FREEZE_DATE) -> EventSet:
    c = coins
    dropped = {
        "never_traded": int((~c.ever_traded).sum()),
        "no_birth_date": int((c.ever_traded & c.birth_date.isna()).sum()),
        "dead_without_death_date": int((c.ever_traded & ~c.is_active & c.death_date.isna()).sum()),
        "death_before_birth": int(c.dq_death_before_birth.sum()),
        "born_after_freeze": int((c.birth_date.notna() & (pd.to_datetime(c.birth_date) > pd.Timestamp(freeze))).sum()),
    }
    base = c[
        c.ever_traded
        & c.birth_date.notna()
        & (c.is_active | c.death_date.notna())
        & ~c.dq_death_before_birth
        & (pd.to_datetime(c.birth_date) <= pd.Timestamp(freeze))
    ].copy()
    if excl_stables:
        dropped["stables_wrapped_tokenized"] = int(base.is_stable_or_wrapped.sum())
        base = base[~base.is_stable_or_wrapped]
    base["exit_date"] = [d if (not a and d is not None) else freeze for a, d in zip(base.is_active, base.death_date)]
    base["exit_date"] = [min(d, freeze) for d in base.exit_date]
    base["event"] = (~base.is_active).astype(int)
    if excl_mig:
        mig = (base.migration_verified | base.migration_auto) & (base.event == 1)
        dropped["migrations_censored"] = int(mig.sum())
        base.loc[mig, "event"] = 0
    base["entry_date"] = base.birth_date
    base["duration"] = [_years(a, b) for a, b in zip(base.entry_date, base.exit_date)]
    base["birth_year"] = [d.year for d in base.entry_date]
    base["is_token"] = base.is_token.astype(int)
    base["infinite_supply"] = base.infinite_supply.astype(int)
    base["is_mineable"] = base.is_mineable.astype(int)
    base["boom_index"] = base.boom_index.astype(float).fillna(base.boom_index.median())
    base["boom_birth"] = (base.boom_index >= 0.9).astype(int)
    base["lull_birth"] = (base.boom_index <= 0.5).astype(int)
    base = _one_hot_platform(base)
    base["entry_rank"] = np.nan
    keep = ["cmc_id", "name", "symbol", "entry_date", "exit_date", "duration", "event", "birth_year", "boom_index", "boom_regime",
            "platform_group", "category", "cause", "notice_class"] + UNIVERSE_COVARIATES
    df = base[[k for k in keep if k in base.columns]].reset_index(drop=True)
    return EventSet(variant_key("all", "hard", excl_mig, excl_stables), "all", "hard", excl_mig, excl_stables, df, dropped)


# -------------------------------------------------------------------- snapshots
def league_entry(dates: np.ndarray, ranks: np.ndarray, league: int, persistence: int = ENTRY_PERSISTENCE_WEEKS) -> int | None:
    """Index of the first week starting a run of >= `persistence` consecutive in-league weeks.
    `ranks` aligned with the full weekly calendar (NaN when absent)."""
    inl = np.nan_to_num(ranks, nan=np.inf) <= league
    run = 0
    for i, v in enumerate(inl):
        run = run + 1 if v else 0
        if run >= persistence:
            return i - persistence + 1
    return None


def rank_exit(ranks: np.ndarray, start: int, league: int, confirm: int = RANK_EXIT_CONFIRM_WEEKS) -> int | None:
    """First index after `start` that begins a run of >= `confirm` consecutive weeks out of the
    league with no return. Returns None when no confirmed exit is observable."""
    out = np.nan_to_num(ranks, nan=np.inf) > league
    n = len(ranks)
    i = start
    while i < n:
        if out[i]:
            j = i
            while j < n and out[j]:
                j += 1
            if j - i >= confirm:
                return i
            i = j
        else:
            i += 1
    return None


def economic_death(prices: np.ndarray, start: int, drawdown: float = ECON_DRAWDOWN, recovery: float = ECON_RECOVERY_MULT, confirm: int = ECON_CONFIRM_WEEKS) -> int | None:
    """First index where price <= (1-drawdown) * running max (since entry) and, over the next
    `confirm` weeks, the price never reaches `recovery` x the lowest price seen so far in that
    window (a bounce off a later low counts; a further decline does not).
    Missing prices count as 'no recovery observed'."""
    p = prices.astype(float)
    n = len(p)
    peak = -np.inf
    for i in range(start, n):
        if np.isfinite(p[i]):
            peak = max(peak, p[i])
        if not np.isfinite(p[i]) or not np.isfinite(peak) or peak <= 0:
            continue
        if p[i] <= (1 - drawdown) * peak:
            if i + confirm >= n:
                return None  # cannot be confirmed yet (censored)
            window = p[i : i + confirm + 1]
            running_low = np.fmin.accumulate(window)  # NaN-skipping running minimum
            with np.errstate(invalid="ignore"):
                recovered = np.any(window >= recovery * running_low)
            if not recovered:
                return i
    return None


def snapshot_events(
    coins: pd.DataFrame,
    snaps: pd.DataFrame,
    global_daily: pd.DataFrame,
    scope: str,
    death_def: str,
    excl_mig: bool,
    excl_stables: bool,
    freeze: date = FREEZE_DATE,
) -> EventSet:
    weekly = snaps[snaps.cadence == "weekly"]
    cal = np.array(sorted(weekly.snapshot_date.unique()))
    pos = {d: i for i, d in enumerate(cal)}
    n = len(cal)
    league = {"top100": 100, "top500": 500, "all": 10**9}[scope]
    censor_shift = death_def in ("rank", "economic")
    censor_date = cal[-1] - timedelta(weeks=52) if censor_shift else freeze
    cinfo = coins.set_index("cmc_id")
    cmap = {}
    if not global_daily.empty:
        cmap = dict(zip(pd.to_datetime(global_daily.metric_date).dt.date, global_daily.cycle_ratio_c))
    # monthly prices complement weekly ones for coins that fall out of the weekly Top-1000
    monthly = snaps[snaps.cadence == "monthly"]
    rows = []
    dropped = {"no_entry": 0, "entry_after_censor": 0, "stables": 0}
    for cid, g in weekly.groupby("cmc_id"):
        cid = int(cid)
        if cid not in cinfo.index:
            continue
        ci = cinfo.loc[cid]
        if excl_stables and bool(ci.is_stable_or_wrapped):
            dropped["stables"] += 1
            continue
        ranks = np.full(n, np.nan)
        prices = np.full(n, np.nan)
        idx = [pos[d] for d in g.snapshot_date]
        ranks[idx] = g.cmc_rank.values
        prices[idx] = g.price_usd.values
        mg = monthly[monthly.cmc_id == cid] if death_def == "economic" else None
        if mg is not None and len(mg):
            for d, p in zip(mg.snapshot_date, mg.price_usd):
                k = np.searchsorted(cal, d)
                if k < n and np.isnan(prices[k]):
                    prices[k] = p
        e = league_entry(cal, ranks, league, ENTRY_PERSISTENCE_WEEKS if scope != "all" else 1)
        if e is None:
            dropped["no_entry"] += 1
            continue
        entry = cal[e]
        if entry > censor_date:
            dropped["entry_after_censor"] += 1
            continue
        hard = ci.death_date if (not ci.is_active and ci.death_date is not None) else None
        is_mig = bool(ci.migration_verified or ci.migration_auto)
        if hard is not None and excl_mig and is_mig:
            hard_event = None  # censored at its migration date
            mig_censor = hard
        else:
            hard_event, mig_censor = hard, None
        event_date = None
        if death_def == "hard":
            event_date = hard_event
        elif death_def == "rank":
            x = rank_exit(ranks, e, league)
            event_date = cal[x] if x is not None else None
            if hard_event is not None and (event_date is None or hard_event < event_date):
                event_date = hard_event
        else:
            x = economic_death(prices, e)
            event_date = cal[x] if x is not None else None
            if hard_event is not None and (event_date is None or hard_event < event_date):
                event_date = hard_event
        end = min(censor_date, mig_censor) if mig_censor else censor_date
        if event_date is not None and event_date <= end:
            exit_date, event = event_date, 1
        else:
            exit_date, event = end, 0
        if exit_date <= entry:
            exit_date = entry + timedelta(days=1)
        r0 = g[g.snapshot_date == entry].iloc[0]
        mcap = r0.market_cap_usd if pd.notna(r0.market_cap_usd) else np.nan
        vol = r0.volume_24h_usd if pd.notna(r0.volume_24h_usd) else np.nan
        turnover = vol / mcap if (mcap and mcap > 0 and np.isfinite(vol)) else np.nan
        c_birth = cmap.get(entry)
        rows.append(
            {
                "cmc_id": cid, "name": ci["name"], "symbol": ci.symbol,
                "entry_date": entry, "exit_date": exit_date, "duration": _years(entry, exit_date), "event": event,
                "entry_rank": float(r0.cmc_rank), "entry_pairs": float(r0.num_market_pairs) if pd.notna(r0.num_market_pairs) else np.nan,
                "entry_mcap": mcap, "entry_turnover": turnover,
                "peak_rank": float(np.nanmin(ranks)), "birth_year": entry.year,
                "birth_c": c_birth, "is_token": int(pd.notna(r0.platform_id)),
                "platform_group": ci.platform_group, "infinite_supply": int(bool(ci.infinite_supply)),
                "is_mineable": int(bool(r0.is_mineable) or bool(ci.is_mineable)),
                "cause": ci.cause, "category": ci.category,
            }
        )
    df = pd.DataFrame(rows)
    if len(df):
        df["log_entry_rank"] = np.log(df.entry_rank.clip(lower=1))
        df["log_pairs_entry"] = np.log1p(df.entry_pairs.fillna(0))
        # fixed clip shared with the browser scorer (web/src/lib/scoring.ts)
        t = np.log(1e-6 + df.entry_turnover.astype(float)).clip(-14.0, 3.0)
        df["log_turnover_entry"] = t.fillna(np.nanmedian(t) if t.notna().any() else 0)
        df["birth_euphoria"] = (df.birth_c.astype(float) >= EUPHORIA_C).astype(int)
        df["birth_winter"] = (df.birth_c.astype(float) <= WINTER_C).astype(int)
        df["birth_regime"] = np.where(df.birth_euphoria == 1, "Euphoria", np.where(df.birth_winter == 1, "Winter", "Transition"))
        df.loc[df.birth_c.isna(), "birth_regime"] = None
        df = _one_hot_platform(df)
    return EventSet(variant_key(scope, death_def, excl_mig, excl_stables), scope, death_def, excl_mig, excl_stables, df, dropped)


def all_variants(coins: pd.DataFrame, snaps: pd.DataFrame | None, global_daily: pd.DataFrame | None) -> list[EventSet]:
    out: list[EventSet] = []
    for m in (True, False):
        for s in (True, False):
            out.append(universe_events(coins, m, s))
    if snaps is not None and len(snaps):
        gd = global_daily if global_daily is not None else pd.DataFrame()
        for scope in ("top100", "top500"):
            for d in ("hard", "rank", "economic"):
                for m in (True, False):
                    for s in (True, False):
                        out.append(snapshot_events(coins, snaps, gd, scope, d, m, s))
        for d in ("economic",):
            for m in (True, False):
                for s in (True, False):
                    out.append(snapshot_events(coins, snaps, gd, "all", d, m, s))
    return out
