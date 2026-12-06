"""Leading signal of death.

* Event study (snapshots tier): align every hard-dead coin on its death week T=0 and follow
  num_market_pairs (indexed to 100 at T-52w) and volume/mcap over [T-52w, T], against a control
  group of survivors with the same rank bucket at T-52w.
* Death profile (universe tier): what a coin looks like on its last recorded quote.
* Living watchlist: active coins that already match that profile.
"""

from __future__ import annotations

from datetime import date, timedelta

import numpy as np
import pandas as pd

from ..config import RANDOM_SEED


def death_profile(last: pd.DataFrame) -> dict:
    """last: last quotes of dead coins (num_market_pairs, volume_24h_usd, market_cap_usd, cmc_rank)."""
    def med(col):
        s = pd.to_numeric(last[col], errors="coerce").dropna()
        return float(s.median()) if len(s) else None

    pairs = pd.to_numeric(last.num_market_pairs, errors="coerce").dropna()
    vol = pd.to_numeric(last.volume_24h_usd, errors="coerce").dropna()
    return {
        "n": int(len(last)),
        "pairs_median": med("num_market_pairs"),
        "pairs_share_le1": float((pairs <= 1).mean()) if len(pairs) else None,
        "volume_median": med("volume_24h_usd"),
        "volume_share_lt_1k": float((vol < 1000).mean()) if len(vol) else None,
        "mcap_median": med("market_cap_usd"),
        "last_rank_median": med("cmc_rank"),
    }


def zombie_scores(active: pd.DataFrame, dead_last: pd.DataFrame) -> pd.Series:
    """Score in [0,1]: share of dead coins that were at least as liquid at death as this coin is now
    (averaged over market pairs and 24h volume, plus ATH drawdown when available)."""
    dp = np.sort(pd.to_numeric(dead_last.num_market_pairs, errors="coerce").dropna().values)
    dv = np.sort(pd.to_numeric(dead_last.volume_24h_usd, errors="coerce").dropna().values)
    parts = []
    if len(dp):
        p = pd.to_numeric(active.num_market_pairs, errors="coerce").fillna(0).values
        parts.append(1 - np.searchsorted(dp, p, side="left") / len(dp))
    if len(dv):
        v = pd.to_numeric(active.volume_24h_usd, errors="coerce").fillna(0).values
        parts.append(1 - np.searchsorted(dv, v, side="left") / len(dv))
    if "drawdown" in active and active.drawdown.notna().any():
        parts.append(np.clip(active.drawdown.fillna(0).values, 0, 1))
    if not parts:
        return pd.Series(np.zeros(len(active)), index=active.index)
    return pd.Series(np.mean(parts, axis=0), index=active.index)


def watchlist(active: pd.DataFrame, dead_last: pd.DataFrame, top: int = 100, min_age: float = 1.0) -> tuple[list[dict], dict]:
    a = active.copy()
    a["score"] = zombie_scores(a, dead_last)
    prof = death_profile(dead_last)
    pm, vm = prof["pairs_median"], prof["volume_median"]
    counts = {
        "active_total": int(len(a)),
        "zombie_profile": int(((a.num_market_pairs <= (pm or 0)) & (a.volume_24h_usd.fillna(0) <= (vm or 0))).sum()),
        "pairs_le1": int((a.num_market_pairs.fillna(0) <= 1).sum()),
        "volume_lt_1k": int((a.volume_24h_usd.fillna(0) < 1000).sum()),
    }
    cand = a[(a.age_years.fillna(0) >= min_age) & a.cmc_rank.notna()]
    cand = cand.sort_values(["score", "cmc_rank"], ascending=[False, True]).head(top)
    rows = []
    for _, r in cand.iterrows():
        rows.append(
            {
                "id": int(r.cmc_id), "name": r["name"], "symbol": r.symbol,
                "rank": int(r.cmc_rank) if pd.notna(r.cmc_rank) else None,
                "pairs": int(r.num_market_pairs) if pd.notna(r.num_market_pairs) else None,
                "volume_24h": float(r.volume_24h_usd) if pd.notna(r.volume_24h_usd) else None,
                "market_cap": float(r.market_cap_usd) if pd.notna(r.market_cap_usd) else None,
                "age_years": round(float(r.age_years), 2) if pd.notna(r.age_years) else None,
                **({"drawdown": round(float(r.drawdown), 4) if pd.notna(r.drawdown) else None} if "drawdown" in r else {}),
                "score": round(float(r.score), 4),
            }
        )
    return rows, counts


def event_study(weekly: pd.DataFrame, death_dates: dict[int, date], min_weeks: int = 26, seed: int = RANDOM_SEED) -> dict | None:
    """weekly: snapshot_date, cmc_id, cmc_rank, num_market_pairs, volume_24h_usd, market_cap_usd."""
    w = weekly.copy()
    w["snapshot_date"] = pd.to_datetime(w.snapshot_date)
    dates = np.array(sorted(w.snapshot_date.unique()))
    if len(dates) < 60:
        return None
    by_id = {cid: g.set_index("snapshot_date").sort_index() for cid, g in w.groupby("cmc_id")}
    taus = np.arange(-52, 1)
    traj, turn, leads, ctrl_bucket = [], [], [], []
    for cid, dd in death_dates.items():
        g = by_id.get(cid)
        if g is None:
            continue
        T = pd.Timestamp(dd)
        # anchor on the last weekly snapshot at or before the death date
        last_idx = np.searchsorted(dates, np.datetime64(T), side="right") - 1
        if last_idx < 52:
            continue
        window = dates[last_idx - 52 : last_idx + 1]
        sub = g.reindex(window)
        if sub.num_market_pairs.notna().sum() < min_weeks:
            continue
        base = sub.num_market_pairs.iloc[:4].dropna()
        if base.empty or base.iloc[0] <= 0:
            continue
        b = float(base.iloc[0])
        traj.append((sub.num_market_pairs.values / b) * 100)
        turn.append((sub.volume_24h_usd / sub.market_cap_usd).values)
        peak = np.fmax.accumulate(np.nan_to_num(sub.num_market_pairs.values, nan=0))
        below = np.nonzero((sub.num_market_pairs.values < 0.5 * peak) & np.isfinite(sub.num_market_pairs.values))[0]
        if len(below):
            leads.append(52 - below[0])
        r0 = sub.cmc_rank.dropna()
        ctrl_bucket.append(int(r0.iloc[0]) if len(r0) else None)
    if len(traj) < 10:
        return None
    A = np.vstack(traj)
    TU = np.vstack(turn)
    # control: survivors in the same rank band, aligned on a random week with >= 52w of follow-up
    rng = np.random.default_rng(seed)
    dead_ids = set(death_dates)
    alive = [cid for cid in by_id if cid not in dead_ids]
    ctrl = []
    for r in [b for b in ctrl_bucket if b is not None][:2000]:
        for _ in range(5):
            cid = alive[rng.integers(len(alive))]
            g = by_id[cid]
            if g.cmc_rank.dropna().empty:
                continue
            near = g[(g.cmc_rank >= r * 0.7) & (g.cmc_rank <= r * 1.3)]
            if near.empty:
                continue
            start = near.index[rng.integers(len(near))]
            si = np.searchsorted(dates, np.datetime64(start))
            if si + 52 >= len(dates):
                continue
            sub = g.reindex(dates[si : si + 53]).num_market_pairs
            if sub.notna().sum() < min_weeks or not sub.iloc[0] or np.isnan(sub.iloc[0]):
                continue
            ctrl.append(sub.values / sub.iloc[0] * 100)
            break
    C = np.vstack(ctrl) if ctrl else np.full((1, 53), np.nan)
    q = lambda M, p: np.round(np.nanpercentile(M, p, axis=0), 3).tolist()  # noqa: E731
    return {
        "tau_weeks": taus.tolist(),
        "pairs_median": q(A, 50),
        "pairs_p25": q(A, 25),
        "pairs_p75": q(A, 75),
        "turnover_median": np.round(np.nanmedian(TU, axis=0), 6).tolist(),
        "control_pairs_median": q(C, 50),
        "n_dead": int(len(A)),
        "n_control": int(len(ctrl)),
        "lead_time_weeks_median": float(np.median(leads)) if leads else None,
    }


def weeks_between(a: date, b: date) -> int:
    return int((b - a) / timedelta(weeks=1))
