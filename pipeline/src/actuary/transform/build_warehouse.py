"""Build the analytical warehouse (Parquet; query it with DuckDB if you like):

coins.parquet         one row per CMC id: registry + metadata + last quote + birth/death
snapshots.parquet     weekly Top-1000 + monthly extended ranking snapshots (keyed tier only)
global_daily.parquet  daily total market cap, cycle ratio c(t), birth regime (keyed tier only)
boom_monthly.parquet  listing-boom index from the registry itself (both tiers)
"""

from __future__ import annotations

import json
import logging
import re
from datetime import date, datetime, timezone

import numpy as np
import pandas as pd

from ..config import CURATED, FREEZE_DATE, WAREHOUSE
from ..analytics.cox_vintage import cycle_ratio, regime_of
from . import loaders
from .detect_migrations import apply_migrations

log = logging.getLogger("actuary.warehouse")

# Mirrored by PLATFORM_ALIASES in web/src/lib/scoring.ts (the browser scorer); keep the two identical.
PLATFORM_GROUPS = {
    "Ethereum": "Ethereum",
    "BNB Smart Chain (BEP20)": "BNB",
    "BNB Beacon Chain (BEP2)": "BNB",
    "BNB": "BNB",
    "Solana": "Solana",
    "Base": "Base",
}


def platform_group(name: str | None) -> str:
    if name is None or (isinstance(name, float) and np.isnan(name)) or not str(name).strip():
        return "Native"
    return PLATFORM_GROUPS.get(name, "Other")


def load_exclusions() -> dict:
    return json.loads((CURATED / "exclusions.json").read_text(encoding="utf-8"))


def is_excluded(tags, name: str | None, cid: int, ex: dict) -> bool:
    tagset = set(tags or [])
    if cid in set(ex.get("ids", [])):
        return True
    if tagset & set(ex.get("tags", [])):
        return True
    n = (name or "").lower()
    return any(re.search(p, n) for p in ex.get("name_patterns", []))


def _d(x) -> date | None:
    if x is None or (isinstance(x, float) and np.isnan(x)) or x is pd.NaT:
        return None
    if isinstance(x, pd.Timestamp):
        return None if pd.isna(x) else x.date()
    if isinstance(x, datetime):
        return x.date()
    if isinstance(x, date):
        return x
    return None


def build_coins(root=None, freeze: date = FREEZE_DATE) -> pd.DataFrame:
    m = loaders.load_map(root)
    if m.empty:
        raise SystemExit("no /v1/cryptocurrency/map responses in raw_cache: run `make harvest` or `make ingest` first")
    info = loaders.load_info(root)
    quotes = loaders.load_last_quotes(root)
    latest = loaders.load_listings_latest(root)
    perf = loaders.load_price_performance(root)
    snaps_seen = set()
    for row in loaders.iter_snapshot_rows(root):
        snaps_seen.add(row["cmc_id"])

    c = m.copy()
    if not info.empty:
        c = c.merge(info, on="cmc_id", how="left")
    for col in ("category", "date_added", "date_launched", "notice", "tags", "infinite_supply", "logo", "website_domain", "twitter_username", "source_code"):
        if col not in c:
            c[col] = None
    # last quote (dead coins) and current listing (live coins)
    q = quotes.rename(columns={
        "cmc_rank": "q_rank", "num_market_pairs": "q_pairs", "price_usd": "q_price", "volume_24h_usd": "q_volume",
        "market_cap_usd": "q_mcap", "date_added": "q_date_added", "quote_last_updated": "q_last_updated",
        "infinite_supply": "q_infinite_supply",
    })
    keep_q = ["cmc_id", "q_rank", "q_pairs", "q_price", "q_volume", "q_mcap", "q_date_added", "q_last_updated", "q_infinite_supply", "is_mineable", "q_has_history"]
    if not q.empty:
        c = c.merge(q[[k for k in keep_q if k in q]], on="cmc_id", how="left")
    L = latest.rename(columns={
        "cmc_rank": "cur_rank", "num_market_pairs": "cur_pairs", "price_usd": "cur_price", "volume_24h_usd": "cur_volume",
        "market_cap_usd": "cur_mcap", "date_added": "l_date_added", "infinite_supply": "l_infinite_supply", "is_mineable": "l_mineable",
    })
    keep_l = ["cmc_id", "cur_rank", "cur_pairs", "cur_price", "cur_volume", "cur_mcap", "l_date_added", "l_infinite_supply", "l_mineable", "tags_q"]
    if not L.empty:
        c = c.merge(L[[k for k in keep_l if k in L]], on="cmc_id", how="left")
    if not perf.empty:
        c = c.merge(perf, on="cmc_id", how="left")
    for col in ("q_rank", "q_pairs", "q_price", "q_volume", "q_mcap", "q_date_added", "q_last_updated", "cur_rank", "cur_pairs",
                "cur_price", "cur_volume", "cur_mcap", "l_date_added", "ath_usd", "ath_drawdown_pct", "is_mineable", "l_mineable",
                "q_infinite_supply", "l_infinite_supply", "tags_q", "q_has_history"):
        if col not in c:
            c[col] = None

    # birth: CMC listing date (available for dead and alive coins alike => no differential bias)
    c["birth_ts"] = c.date_added.combine_first(c.q_date_added).combine_first(c.l_date_added).combine_first(c.first_historical_data)
    c["birth_date"] = c.birth_ts.map(_d)
    # death (hard): keyed map last_historical_data, else the last v3 quote timestamp
    c["death_source"] = None
    c.loc[~c.is_active & c.last_historical_data.notna(), "death_source"] = "map.last_historical_data"
    c.loc[~c.is_active & c.last_historical_data.isna() & c.q_last_updated.notna(), "death_source"] = "v3.quotes.last_updated"
    death_ts = c.last_historical_data.where(~c.is_active).combine_first(c.q_last_updated.where(~c.is_active))
    c["death_date"] = death_ts.map(_d)
    c.loc[c.is_active, "death_date"] = None
    # did the coin ever have market data on CMC?
    traded_quote = c.q_has_history.fillna(False).astype(bool) | c.q_price.fillna(0).astype(float).gt(0)
    c["ever_traded"] = c.is_active | c.last_historical_data.notna() | traded_quote | c.cmc_id.isin(snaps_seen)
    # tags / flags
    c["tags"] = [t if isinstance(t, list) else (tq if isinstance(tq, list) else []) for t, tq in zip(c.tags, c.tags_q)]
    c["is_mineable"] = [bool(("mineable" in (t or [])) or (mm is True) or (lm is True)) for t, mm, lm in zip(c.tags, c.is_mineable, c.l_mineable)]
    c["infinite_supply"] = c.infinite_supply.combine_first(c.q_infinite_supply).combine_first(c.l_infinite_supply).fillna(False).astype(bool)
    c["is_token"] = np.where(c.category.notna(), c.category.eq("token"), c.platform_name.notna())
    # a native coin has no parent chain, whatever platform metadata says (same rule as the web scorer)
    c["platform_group"] = [("Native" if cat == "coin" else platform_group(p)) for cat, p in zip(c.category, c.platform_name)]
    ex = load_exclusions()
    c["is_stable_or_wrapped"] = [is_excluded(t, n, int(i), ex) for t, n, i in zip(c.tags, c.name, c.cmc_id)]
    c = apply_migrations(c)
    c["cause"] = [cause_tag(r) for r in c.itertuples()]
    # data quality flags
    bad = c.death_date.notna() & c.birth_date.notna() & (pd.to_datetime(c.death_date) < pd.to_datetime(c.birth_date))
    c["dq_death_before_birth"] = bad
    c["age_years"] = [((freeze - b).days / 365.25) if (b and a) else None for b, a in zip(c.birth_date, c.is_active)]
    return c


def cause_tag(r) -> str:
    if r.is_active:
        return "alive"
    if getattr(r, "migration_verified", False) or getattr(r, "migration_auto", False) or r.notice_class == "migration":
        return "migration"
    if r.notice_class == "exploit_collapse":
        return "exploit_collapse"
    if r.listing_status == "untracked":
        return "untracked"
    pairs = r.q_pairs
    vol = r.q_volume
    if (pairs is not None and not pd.isna(pairs) and pairs <= 1) or (vol is not None and not pd.isna(vol) and vol < 1000):
        return "liquidity_dryup"
    return "silent_delisting"


def build_boom_index(coins: pd.DataFrame, freeze: date = FREEZE_DATE) -> pd.DataFrame:
    """Listing-boom index (trailing, no look-ahead): b3(m) = mean births over months m-2..m among
    coins that ever traded; boom(m) = b3(m) / max_{m-11..m} b3."""
    b = coins[coins.ever_traded & coins.birth_date.notna()].copy()
    months = pd.to_datetime(b.birth_date).dt.to_period("M")
    counts = months.value_counts().sort_index()
    idx = pd.period_range(counts.index.min(), pd.Period(freeze, "M"), freq="M")
    counts = counts.reindex(idx, fill_value=0).astype(float)
    b3 = counts.rolling(3, min_periods=1).mean()
    mx = b3.rolling(12, min_periods=1).max()
    boom = (b3 / mx.replace(0, np.nan)).fillna(0.0)
    out = pd.DataFrame({"month": [str(p) for p in idx], "births": counts.values.astype(int), "births_3m": b3.values, "boom_index": boom.values})
    out["boom_regime"] = np.where(out.boom_index >= 0.9, "Boom", np.where(out.boom_index <= 0.5, "Lull", "Normal"))
    return out


def build_global(root=None) -> pd.DataFrame:
    g = loaders.load_global_daily(root)
    if g.empty:
        return g
    s = g.set_index(pd.to_datetime(g.metric_date)).total_market_cap_usd
    c = cycle_ratio(s)
    g["rolling_365d_mcap_max"] = s.rolling("365D", min_periods=1).max().values
    g["cycle_ratio_c"] = c.values
    g["birth_regime"] = [regime_of(x) for x in c.values]
    fg = loaders.load_fear_greed(root)
    if not fg.empty:
        g = g.merge(fg[["metric_date", "fear_greed_value"]], on="metric_date", how="left")
    return g


def build(root=None, out=WAREHOUSE) -> dict[str, int]:
    out.mkdir(parents=True, exist_ok=True)
    coins = build_coins(root)
    boom = build_boom_index(coins)
    month = pd.to_datetime(coins.birth_date).dt.to_period("M").astype(str)
    coins["boom_index"] = month.map(dict(zip(boom.month, boom.boom_index)))
    coins["boom_regime"] = month.map(dict(zip(boom.month, boom.boom_regime)))
    snaps = loaders.load_snapshots(root)
    glob_daily = build_global(root)
    if not glob_daily.empty:
        cmap = dict(zip(pd.to_datetime(glob_daily.metric_date).dt.date, glob_daily.cycle_ratio_c))
        coins["birth_c"] = coins.birth_date.map(lambda d: cmap.get(d) if d else None)
    else:
        coins["birth_c"] = None
    save = coins.copy()
    save["tags"] = save.tags.map(lambda t: json.dumps(t or []))
    for col in save.columns:
        if save[col].dtype == object:
            save[col] = save[col].map(lambda v: v.isoformat() if isinstance(v, (date, datetime)) else v)
    save.to_parquet(out / "coins.parquet", index=False)
    boom.to_parquet(out / "boom_monthly.parquet", index=False)
    if not snaps.empty:
        snaps.to_parquet(out / "snapshots.parquet", index=False)
    if not glob_daily.empty:
        glob_daily.to_parquet(out / "global_daily.parquet", index=False)
    meta = {
        "built_at": datetime.now(timezone.utc).isoformat(),
        "coins": int(len(coins)),
        "snapshots_rows": int(len(snaps)),
        "global_days": int(len(glob_daily)),
        "tier_snapshots": bool(len(snaps) and len(glob_daily)),
    }
    (out / "meta.json").write_text(json.dumps(meta, indent=1))
    log.info("warehouse: %s", meta)
    return meta


def read_coins(out=WAREHOUSE) -> pd.DataFrame:
    c = pd.read_parquet(out / "coins.parquet")
    c["tags"] = c.tags.map(lambda s: json.loads(s) if isinstance(s, str) else [])
    for col in ("birth_date", "death_date"):
        c[col] = pd.to_datetime(c[col], errors="coerce").dt.date
    c[["birth_date", "death_date"]] = c[["birth_date", "death_date"]].astype(object).where(c[["birth_date", "death_date"]].notna(), None)
    return c
