"""Run every analytics module on the warehouse and write the typed JSON bundles consumed by the web
app (contract: web/src/lib/types.ts) to web/public/data/."""

from __future__ import annotations

import hashlib
import json
import logging
import math
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from ..config import FREEZE_DATE, HISTORY_START, PROOF_DIR, RAW_CACHE, WAREHOUSE, WEB_DATA
from ..receipts import aggregate_ledger, load_ledger
from ..transform.build_events import (
    SNAPSHOT_COVARIATES,
    UNIVERSE_COVARIATES,
    EventSet,
    all_variants,
)
from ..transform.build_warehouse import read_coins
from . import cox_vintage, dead_twins, kaplan_meier as km, lindy_weibull as lw, migration_matrix, pre_delisting, survivorship_bt

log = logging.getLogger("actuary.export")

VINTAGES = [(2009, 2016, "2013–2016"), (2017, 2018, "2017–2018"), (2019, 2020, "2019–2020"), (2021, 2022, "2021–2022"), (2023, 2024, "2023–2024"), (2025, 2026, "2025–2026")]


# ------------------------------------------------------------------- helpers
def clean(obj: Any) -> Any:
    """Recursively replace NaN/inf by None and numpy scalars by python ones."""
    if isinstance(obj, dict):
        return {str(k): clean(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [clean(v) for v in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        f = float(obj)
        return None if not math.isfinite(f) else f
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    if isinstance(obj, (date, datetime, pd.Timestamp)):
        return obj.isoformat()[:10] if isinstance(obj, date) and not isinstance(obj, datetime) else obj.isoformat()
    if isinstance(obj, np.ndarray):
        return clean(obj.tolist())
    return obj


def write_json(name: str, obj: Any, out: Path = WEB_DATA) -> int:
    out.mkdir(parents=True, exist_ok=True)
    data = json.dumps(clean(obj), separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    (out / name).write_text(data, encoding="utf-8")
    return len(data)


def r(x, n=4):
    return None if x is None or (isinstance(x, float) and not math.isfinite(x)) else round(float(x), n)


# ------------------------------------------------------------- per-variant stats
def variant_stats(es: EventSet, n_boot: int) -> dict:
    T, E = es.df.duration.values, es.df.event.values
    res = km.km_fit(T, E)
    med, med_lo, med_hi = km.km_median(res)
    tau10 = min(10.0, res.t_max)
    rm5, _ = km.rmst(res, min(5.0, res.t_max))
    rm10, _ = km.rmst(res, tau10)
    fit = lw.lindy_test(T, E, n_boot=n_boot)
    q_a = {}
    for a in range(0, 11):
        cs = km.conditional_survival(res, a, 1.0)
        q_a[str(a)] = r(1 - cs) if cs is not None else None
    summary = {
        "key": es.key, "scope": es.scope, "death_def": es.death_def,
        "exclude_migrations": es.exclude_migrations, "exclude_stables": es.exclude_stables,
        "n": res.n, "deaths": res.events, "censored": res.n - res.events,
        "median_years": r(med, 3), "median_ci": [r(med_lo, 3), r(med_hi, 3)],
        "rmst5": r(rm5, 3), "rmst10": r(rm10, 3), "rmst_tau": r(tau10, 2),
        "s1": r(km.km_eval(res, 1.0)[0]), "s3": r(km.km_eval(res, 3.0)[0]), "s5": r(km.km_eval(res, 5.0)[0]),
        "e_a": {str(a): r(km.remaining_life(res, a, 10.0), 3) for a in (0, 1, 3, 5)},
        "q_a": q_a,
        "weibull": {**{k: (r(v, 5) if isinstance(v, float) else v) for k, v in fit.to_json().items() if k not in ("n", "events")}},
        "dropped": es.dropped,
    }
    summary["weibull"]["k_ci"] = [r(fit.k_ci[0], 4), r(fit.k_ci[1], 4)]
    t_end = min(res.t_max, 14.0)
    grid = np.round(np.arange(0, t_end + 1e-9, 0.1), 3)
    curve = {
        "km": km.curve_on_grid(res, step=0.05, t_end=t_end),
        "weibull": {"t": grid.tolist(), "s": np.round(lw.weibull_survival(grid, fit.k, fit.lam), 5).tolist()},
    }
    hz = lw.smoothed_hazard(T, E, ages=np.round(np.arange(0.0, min(10.0, res.t_max) + 1e-9, 0.25), 3))
    ages = np.round(np.arange(0.25, 10.0 + 1e-9, 0.25), 3)
    lindy = {
        "fit": summary["weibull"],
        "hazard": {k: [r(v, 5) for v in vals] for k, vals in hz.items()},
        "life_table": [{k: (r(v, 5) if isinstance(v, float) else v) for k, v in row.items()} for row in km.life_table(T, E, 10)],
        "weibull_hazard": {"age": ages.tolist(), "h": np.round(lw.weibull_hazard(ages, fit.k, fit.lam), 5).tolist()},
    }
    return {"summary": summary, "curve": curve, "lindy": lindy, "km": res, "fit": fit}


def group_curves(df: pd.DataFrame, col: str, order: list[str] | None = None, min_n: int = 30) -> list[dict]:
    out = []
    labels = order or sorted(df[col].dropna().unique().tolist())
    for lab in labels:
        g = df[df[col] == lab]
        if len(g) < min_n or g.event.sum() < 3:
            continue
        res = km.km_fit(g.duration.values, g.event.values)
        med, _, _ = km.km_median(res)
        rm5, _ = km.rmst(res, min(5.0, res.t_max))
        c = km.curve_on_grid(res, step=0.1, t_end=min(res.t_max, 14.0))
        out.append({**c, "label": str(lab), "n": int(len(g)), "deaths": int(g.event.sum()), "median_years": r(med, 3), "rmst5": r(rm5, 3)})
    return out


def vintage_label(y: int) -> str | None:
    for a, b, lab in VINTAGES:
        if a <= y <= b:
            return lab
    return None


def groups_for(es: EventSet) -> dict:
    df = es.df.copy()
    df["vintage"] = df.birth_year.map(vintage_label)
    df["type"] = np.where(df.is_token == 1, "Token", "Coin")
    out = {
        "by_vintage": group_curves(df, "vintage", [v[2] for v in VINTAGES]),
        "by_type": group_curves(df, "type", ["Coin", "Token"]),
        "by_platform": group_curves(df, "platform_group", ["Native", "Ethereum", "BNB", "Solana", "Base", "Other"]),
        "logrank": [],
    }
    reg_col = "birth_regime" if "birth_regime" in df and df.birth_regime.notna().any() else ("boom_regime" if "boom_regime" in df else None)
    if reg_col:
        order = ["Euphoria", "Transition", "Winter"] if reg_col == "birth_regime" else ["Boom", "Normal", "Lull"]
        out["by_regime"] = group_curves(df, reg_col, order)
        out["logrank"].append(cox_vintage.logrank(df, reg_col))
    for col in ("vintage", "type", "platform_group"):
        out["logrank"].append(cox_vintage.logrank(df, col))
    return out


def cohort_rows(es: EventSet, freeze: date = FREEZE_DATE) -> dict:
    rows = []
    df = es.df
    for y in sorted(df.birth_year.unique()):
        g = df[df.birth_year == y]
        if len(g) < 10:
            continue
        res = km.km_fit(g.duration.values, g.event.values)
        ret = []
        for a in range(1, 11):
            observable = date(int(y), 1, 1).toordinal() + a * 365.25 <= freeze.toordinal() and res.t_max >= a and res.at_risk_at(a)[0] >= 5
            ret.append(r(km.km_eval(res, a)[0], 4) if observable else None)
        row = {"year": int(y), "n": int(len(g)), "retention": ret, "deaths": int(g.event.sum())}
        if "boom_index" in g:
            row["boom_index"] = r(g.boom_index.mean(), 3)
        if "birth_regime" in g and g.birth_regime.notna().any():
            row["regime"] = g.birth_regime.mode().iloc[0]
        elif "boom_regime" in g and g.boom_regime.notna().any():
            row["regime"] = g.boom_regime.mode().iloc[0]
        rows.append(row)
    return {"ages": list(range(1, 11)), "rows": rows}


# ------------------------------------------------------------------------- cox
def cox_bundle(es: EventSet, covariates: list[str], tier: str, boom: pd.DataFrame | None, gdaily: pd.DataFrame | None = None) -> dict:
    df = es.df.dropna(subset=[c for c in covariates if c in es.df.columns]).copy()
    cph = cox_vintage.fit_cox(df, covariates)
    table = cox_vintage.cox_table(cph, df)
    val = cox_vintage.temporal_validation(df, covariates, freeze=FREEZE_DATE)
    out = {
        "key": es.key, "tier": tier, "n": int(len(df)), "deaths": int(df.event.sum()),
        "covariates": [{k: (r(v, 6) if isinstance(v, float) else v) for k, v in row.items()} for row in table],
        "baseline": cox_vintage.baseline_curve(cph),
        "concordance_train": r(cph.concordance_index_, 4),
        "validation": val,
        "platform_groups": ["Ethereum", "BNB", "Solana", "Base", "Other"],
        "reference_platform": "Native",
        "feature_notes": {
            "is_token": "1 if /v2/cryptocurrency/info category == 'token'",
            "platform_*": "one-hot of the parent chain from /v1/cryptocurrency/map platform.name (Native = no platform)",
            "is_mineable": "'mineable' in /v2/cryptocurrency/info tags",
            "boom_birth": "listing-boom index of the listing month >= 0.9 (boom_index lookup below)",
            "lull_birth": "listing-boom index of the listing month <= 0.5",
            "log_entry_rank": "ln(cmc_rank) at league entry (snapshots tier); live: current rank",
            "log_pairs_entry": "ln(1 + num_market_pairs) at entry; live: current pairs",
            "log_turnover_entry": "ln(1e-6 + volume_24h / market_cap) at entry, clipped to [-14, 3]",
            "birth_euphoria": "cycle ratio c(entry) >= 0.90 (global-metrics historical)",
            "birth_winter": "cycle ratio c(entry) <= 0.50",
        },
    }
    if boom is not None:
        out["boom_index"] = {m: r(v, 4) for m, v in zip(boom.month, boom.boom_index)}
    if gdaily is not None and len(gdaily):
        g = gdaily.assign(month=pd.to_datetime(gdaily.metric_date).dt.strftime("%Y-%m"))
        out["cycle_c"] = {m: r(v, 4) for m, v in g.groupby("month").cycle_ratio_c.mean().items()}
    return out


def coin_features(coins: pd.DataFrame, freeze: date = FREEZE_DATE) -> dict:
    """Raw inputs of every living coin so the certificate can score offline (web/src/lib/scoring.ts)."""
    a = coins[coins.is_active].sort_values("cmc_id")
    rows = []
    for x in a.itertuples():
        b = x.birth_date
        cat = x.category if isinstance(x.category, str) else None
        rows.append([
            int(x.cmc_id), b.isoformat() if b else None, cat,
            x.platform_name if isinstance(x.platform_name, str) else None,
            int(bool(x.infinite_supply)), int(bool(x.is_mineable)),
            None if pd.isna(x.cur_rank) else int(x.cur_rank), None if pd.isna(x.cur_pairs) else int(x.cur_pairs),
            None if pd.isna(x.cur_volume) else r(float(x.cur_volume), 2), None if pd.isna(x.cur_mcap) else r(float(x.cur_mcap), 2),
        ])
    return {
        "columns": ["id", "birth", "category", "platform", "infinite_supply", "mineable", "rank", "pairs", "volume_24h", "market_cap"],
        "rows": rows,
        "as_of": freeze.isoformat(),
    }


# ------------------------------------------------------------------- graveyard
def graveyard(coins: pd.DataFrame) -> dict:
    dead = coins[~coins.is_active & coins.ever_traded].copy()
    dead = dead.sort_values(["death_date", "cmc_id"], na_position="last")
    rows = []
    for x in dead.itertuples():
        life = ((x.death_date - x.birth_date).days / 365.25) if (x.death_date and x.birth_date) else None
        notice = x.notice if isinstance(x.notice, str) else ""
        notice = " ".join(notice.split())[:220] or None
        rows.append([
            int(x.cmc_id), x.name, x.symbol, x.slug,
            x.birth_date.isoformat() if x.birth_date else None,
            x.death_date.isoformat() if x.death_date else None,
            r(life, 2), x.cause, x.platform_group, x.category,
            None if pd.isna(x.q_pairs) else int(x.q_pairs),
            None if pd.isna(x.q_volume) else r(x.q_volume, 2),
            None if pd.isna(x.q_mcap) else r(x.q_mcap, 0),
            None if pd.isna(x.q_rank) else int(x.q_rank),
            None if pd.isna(getattr(x, "peak_rank", np.nan)) else int(x.peak_rank),
            notice,
        ])
    counts = dead.cause.value_counts().to_dict()
    for k in ("migration", "exploit_collapse", "liquidity_dryup", "silent_delisting", "untracked"):
        counts.setdefault(k, 0)
    births = coins[coins.ever_traded & coins.birth_date.notna()].birth_date.map(lambda d: d.year).value_counts()
    deaths = dead[dead.death_date.notna()].death_date.map(lambda d: d.year).value_counts()
    years = sorted(set(births.index) | set(deaths.index))
    return {
        "columns": ["id", "name", "symbol", "slug", "birth", "death", "life_years", "cause", "platform", "category", "last_pairs", "last_volume", "last_mcap", "last_rank", "peak_rank", "notice"],
        "rows": rows,
        "counts": {k: int(v) for k, v in counts.items()},
        "by_year": [{"year": int(y), "births": int(births.get(y, 0)), "deaths": int(deaths.get(y, 0))} for y in years],
    }


def directory(coins: pd.DataFrame) -> dict:
    c = coins[coins.ever_traded | coins.is_active].copy()
    c["rk"] = c.cur_rank.fillna(c.map_rank)
    c = c.sort_values(["is_active", "rk"], ascending=[False, True], na_position="last")
    rows = [[int(x.cmc_id), x.name, x.symbol, x.slug, None if pd.isna(x.rk) else int(x.rk), 1 if x.is_active else 0] for x in c.itertuples()]
    return {"columns": ["id", "name", "symbol", "slug", "rank", "is_active"], "rows": rows}


# ------------------------------------------------------------------ provenance
PURPOSE = {
    "/v1/cryptocurrency/map": ("Universe registry: active / inactive / untracked, first & last historical data", "universe"),
    "/v2/cryptocurrency/info": ("Listing date, launch date, notice (migrations, exploits), tags, category, urls", "universe"),
    "/v3/cryptocurrency/quotes/latest": ("Last data point of dead coins (death date proxy); live certificate quotes", "universe"),
    "/v3/cryptocurrency/listings/latest": ("Current rank / market pairs / volume of every active coin (zombie watchlist)", "universe"),
    "/v3/fear-and-greed/historical": ("Sentiment context for regimes", "universe"),
    "/v1/altcoin-season-index/historical": ("Macro context", "universe"),
    "/v1/global-metrics/quotes/latest": ("Live telemetry ribbon (tracked / active coins)", "live"),
    "/v3/index/cmc100-latest": ("Macro context", "universe"),
    "/v1/cryptocurrency/listings/historical": ("13 years of weekly Top-1000 + monthly extended ranking snapshots", "snapshots"),
    "/v1/global-metrics/quotes/historical": ("Total market cap since 2013 -> cycle ratio c(t), birth regimes", "snapshots"),
    "/v2/cryptocurrency/price-performance-stats/latest": ("All-time-high drawdown of survivors", "snapshots"),
    "/v1/cryptocurrency/listings/new": ("Newborn cohort", "snapshots"),
    "/v1/key/info": ("Credit usage reconciliation", "snapshots"),
}


def provenance_manifest(mode: str, verify: dict | None = None) -> dict:
    agg = aggregate_ledger(load_ledger(RAW_CACHE / "ledger.jsonl"))
    endpoints = []
    for row in agg["endpoints"]:
        purpose, tier = PURPOSE.get(row["endpoint"], ("", "universe"))
        method = "POST" if row["endpoint"] in ("/v1/dex/holders/list", "/v1/dex/holders/detail") else "GET"
        endpoints.append({
            "method": method, "path": row["endpoint"], "mode": row["mode"], "calls": row["calls"], "ok": row["ok"],
            "credits": row["credits"], "errors": row["errors"], "first_ts": row["first_ts"], "last_ts": row["last_ts"],
            "purpose": purpose, "tier": tier,
        })
    proofs = []
    mpath = PROOF_DIR / "manifest.json"
    if mpath.exists():
        for f in json.loads(mpath.read_text()).get("files", []):
            proofs.append({k: f.get(k) for k in ("file", "endpoint", "params", "sha256", "status_timestamp", "credit_count", "bytes", "mode", "original_response_sha256")})
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "mode": mode,
        "endpoints": endpoints,
        "proofs": proofs,
        "totals": {"calls": agg["totals"]["calls"], "credits": agg["totals"]["credits"], "credits_keyed": agg["totals"]["credits_keyed"], "errors": agg["totals"]["errors"]},
        "verify": verify or {"tests_passed": None, "manifest_ok": None, "at": None},
    }


def proof_ref(endpoint: str, fields: str, mode: str, proof: str | None = None, **kw) -> dict:
    ref = {"endpoint": endpoint, "fields": fields, "mode": mode}
    if proof:
        ref["proof"] = f"docs/proof/{proof}"
        p = PROOF_DIR / proof
        if p.exists():
            ref["sha256"] = hashlib.sha256(p.read_bytes()).hexdigest()
            try:
                st = (json.loads(p.read_text()).get("payload") or {}).get("status") or {}
                ref["status_timestamp"] = st.get("timestamp")
                ref["credit_count"] = st.get("credit_count")
            except json.JSONDecodeError:
                pass
    ref.update(kw)
    return ref


def dataset_hash(paths: list[Path]) -> str:
    h = hashlib.sha256()
    for p in sorted(paths):
        if p.exists():
            h.update(p.name.encode())
            h.update(p.read_bytes())
    return h.hexdigest()


# ----------------------------------------------------------------------- main
def export(n_boot: int = 1000, out: Path = WEB_DATA, warehouse: Path = WAREHOUSE, root: Path | None = None) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    coins = read_coins(warehouse)
    snaps = pd.read_parquet(warehouse / "snapshots.parquet") if (warehouse / "snapshots.parquet").exists() else None
    gdaily = pd.read_parquet(warehouse / "global_daily.parquet") if (warehouse / "global_daily.parquet").exists() else None
    boom = pd.read_parquet(warehouse / "boom_monthly.parquet") if (warehouse / "boom_monthly.parquet").exists() else None
    if snaps is not None:
        snaps["snapshot_date"] = pd.to_datetime(snaps.snapshot_date).dt.date
    snapshots_tier = snaps is not None and gdaily is not None and len(snaps) > 0
    mode = "startup" if snapshots_tier else "keyless"
    log.info("export mode=%s coins=%d", mode, len(coins))

    sets = all_variants(coins, snaps if snapshots_tier else None, gdaily)
    sets = [s for s in sets if len(s.df) >= 30 and s.df.event.sum() >= 5]
    stats = {}
    for es in sets:
        log.info("variant %s n=%d deaths=%d", es.key, len(es.df), es.df.event.sum())
        stats[es.key] = variant_stats(es, n_boot=n_boot)
    headline_key = "top100|hard|m1|s1" if "top100|hard|m1|s1" in stats else "all|hard|m1|s1"
    hl = stats[headline_key]["summary"]

    # survival curves + groups (groups for the m1|s1 variants and the headline)
    group_keys = [k for k in stats if k.endswith("m1|s1")]
    write_json("survival_curves.json", {
        "variants": {k: v["curve"] for k, v in stats.items()},
        "groups": {k: groups_for(next(s for s in sets if s.key == k)) for k in group_keys},
    }, out)
    robustness = []
    for k, v in stats.items():
        if k.endswith("m1|s1"):
            s = v["summary"]
            robustness.append({"key": k, "death_def": s["death_def"], "scope": s["scope"], "k": s["weibull"]["k"], "k_ci": s["weibull"]["k_ci"], "median_years": s["median_years"], "verdict": s["weibull"]["verdict"]})
    write_json("lindy_weibull.json", {"variants": {k: v["lindy"] for k, v in stats.items()}, "robustness": robustness}, out)
    heat = {es.key: cohort_rows(es) for es in sets if es.key.endswith("m1|s1")}
    write_json("cohort_heatmap.json", {"variants": heat}, out)

    # Cox: universe model (scores any coin) + snapshots model when available
    uni = next(s for s in sets if s.key == "all|hard|m1|s1")
    cox_u = cox_bundle(uni, UNIVERSE_COVARIATES, "universe", boom)
    write_json("cox_model.json", cox_u, out)
    cox_s = None
    if snapshots_tier:
        sk = next((s for s in sets if s.key == "top500|hard|m1|s1"), None)
        if sk is not None and len(sk.df) > 100:
            cox_s = cox_bundle(sk, SNAPSHOT_COVARIATES, "snapshots", None, gdaily)
            write_json("cox_snapshots.json", cox_s, out)

    # pre-delisting / zombies
    active = coins[coins.is_active].copy()
    active = active.assign(
        cmc_rank=active.cur_rank, num_market_pairs=active.cur_pairs, volume_24h_usd=active.cur_volume,
        market_cap_usd=active.cur_mcap, drawdown=active.ath_drawdown_pct if "ath_drawdown_pct" in active else None,
    )
    event_study = None
    dead_last = pd.DataFrame(columns=["num_market_pairs", "volume_24h_usd", "market_cap_usd", "cmc_rank"])
    if snapshots_tier:
        dd = {int(c): d for c, d, a in zip(coins.cmc_id, coins.death_date, coins.is_active) if (not a) and d}
        weekly = snaps[snaps.cadence == "weekly"]
        event_study = pre_delisting.event_study(weekly, dd)
        last_rows = weekly.sort_values("snapshot_date").groupby("cmc_id").tail(1)
        dead_last = last_rows[last_rows.cmc_id.isin(dd.keys())]
    if len(dead_last) >= 20:
        wl, counts = pre_delisting.watchlist(active, dead_last)
        profile = pre_delisting.death_profile(dead_last)
    else:
        # universe tier: the last keyless quote of a dead coin has price and market cap null and
        # volume 0 (pairs are zeroed too for inactive coins), so it carries no pre-death profile.
        # Use the absolute zombie rule on the live universe instead.
        a = active.copy()
        a["score"] = (
            (a.num_market_pairs.fillna(0) <= 1).astype(float)
            + (a.volume_24h_usd.fillna(0) < 1000).astype(float)
            + (a.market_cap_usd.fillna(0) < 100_000).astype(float)
        ) / 3.0
        fake_dead = pd.DataFrame({"num_market_pairs": [1], "volume_24h_usd": [1000.0], "market_cap_usd": [0], "cmc_rank": [0]})
        _, counts = pre_delisting.watchlist(a, fake_dead, top=0)
        counts["zombie_profile"] = int(((a.num_market_pairs.fillna(0) <= 1) & (a.volume_24h_usd.fillna(0) < 1000)).sum())
        cand = a[(a.age_years.fillna(0) >= 1.0) & a.cmc_rank.notna()].sort_values(["score", "volume_24h_usd", "cmc_rank"], ascending=[False, True, True]).head(100)
        wl = [{"id": int(x.cmc_id), "name": x.name, "symbol": x.symbol, "rank": None if pd.isna(x.cmc_rank) else int(x.cmc_rank),
               "pairs": None if pd.isna(x.num_market_pairs) else int(x.num_market_pairs),
               "volume_24h": None if pd.isna(x.volume_24h_usd) else float(x.volume_24h_usd),
               "market_cap": None if pd.isna(x.market_cap_usd) else float(x.market_cap_usd),
               "age_years": None if pd.isna(x.age_years) else round(float(x.age_years), 2), "score": round(float(x.score), 4)} for x in cand.itertuples()]
        profile = {"n": 0, "pairs_median": None, "pairs_share_le1": None, "volume_median": None, "volume_share_lt_1k": None, "mcap_median": None, "last_rank_median": None,
                   "note": "Keyless v3 quotes return num_market_pairs=0 and price=null for inactive coins, so a pre-death profile needs the weekly snapshots (Startup backfill)."}
    pre = {"death_profile": profile, "watchlist": wl, "watchlist_counts": counts}
    if event_study:
        pre["event_study"] = event_study
    write_json("pre_delisting.json", pre, out)

    # snapshots-only bundles
    if snapshots_tier:
        dd = {int(c): d for c, d, a in zip(coins.cmc_id, coins.death_date, coins.is_active) if (not a) and d}
        monthly = snaps[snaps.cadence == "monthly"][["snapshot_date", "cmc_id", "cmc_rank"]]
        weekly = snaps[snaps.cadence == "weekly"]
        write_json("migration_matrix.json", migration_matrix.build(monthly, weekly[["snapshot_date", "cmc_id", "cmc_rank"]], dd), out)
        write_json("survivorship_backtest.json", backtest_bundle(coins, snaps, dd), out)
        write_json("bump_top20.json", bump_bundle(coins, snaps, gdaily, dd), out)
        twins = snapshot_twins(coins, snaps, gdaily, dd)
    else:
        for name in ("migration_matrix.json", "survivorship_backtest.json", "bump_top20.json", "cox_snapshots.json"):
            (out / name).unlink(missing_ok=True)
        twins = universe_twins(uni)
    write_json("knn_dead_twins.json", twins, out)
    gy = graveyard(coins)
    write_json("graveyard_index.json", gy, out)
    write_json("coin_directory.json", directory(coins), out)
    write_json("coin_features.json", coin_features(coins), out)

    # summary + findings
    live = None
    try:
        from ..transform.loaders import load_global_latest
        gl = load_global_latest(root)
        if gl:
            d = gl["payload"]["data"]
            live = {"active_cryptocurrencies": d.get("active_cryptocurrencies"), "total_cryptocurrencies": d.get("total_cryptocurrencies"), "timestamp": gl["payload"]["status"]["timestamp"]}
    except Exception:  # pragma: no cover
        live = None
    status_counts = coins.listing_status.value_counts().to_dict()
    universe = {
        "total": int(len(coins)), "active": int(status_counts.get("active", 0)), "inactive": int(status_counts.get("inactive", 0)),
        "untracked": int(status_counts.get("untracked", 0)),
        # first ranking snapshot is 2013-04-28; Bitcoin's date_added (2010-07-13) is back-filled history
        "first_listing": max(HISTORY_START, min(d for d in coins.birth_date if d)).isoformat(),
        "ever_traded": int(coins.ever_traded.sum()),
        "dead_with_death_date": int((~coins.is_active & coins.death_date.notna() & coins.ever_traded).sum()),
        **({"live_snapshot": live} if live else {}),
    }
    findings = build_findings(stats, headline_key, cox_u, pre, gy, universe, heat.get(headline_key))
    scopes = sorted({s.scope for s in sets}, key=["top100", "top500", "all"].index)
    defs = sorted({s.death_def for s in sets}, key=["hard", "rank", "economic"].index)
    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "freeze_date": FREEZE_DATE.isoformat(),
        "dataset_sha256": dataset_hash([warehouse / "coins.parquet", warehouse / "snapshots.parquet", warehouse / "global_daily.parquet"]),
        "tiers": {"universe": True, "snapshots": bool(snapshots_tier)},
        "mode": mode,
        "universe": universe,
        "headline_key": headline_key,
        "default_scope": hl["scope"],
        "available_scopes": scopes,
        "available_defs": defs,
        "variants": {k: v["summary"] for k, v in stats.items()},
        "findings": findings,
        "provenance": [
            proof_ref("GET /v1/cryptocurrency/map", "data[].status, data[].first_historical_data", "keyless", "map_active_sample.json"),
            proof_ref("GET /v3/cryptocurrency/quotes/latest", "data[].last_updated (inactive ids)", "keyless", "quotes_latest_inactive_sample.json"),
            proof_ref("GET /v2/cryptocurrency/info", "data.<id>.date_added, notice, tags, category", "keyless", "info_dead_coins_sample.json"),
        ],
    }
    write_json("summary.json", summary, out)
    write_json("provenance_manifest.json", provenance_manifest(mode), out)
    sizes = {p.name: p.stat().st_size for p in sorted(out.glob("*.json"))}
    log.info("bundles: %s", sizes)
    return {"mode": mode, "headline": headline_key, "variants": len(stats), "sizes": sizes}


def fmt_pct(x):
    return "n/a" if x is None else f"{100 * x:.1f}%"


def ci_txt(ci) -> str:
    lo, hi = ci
    return f"{lo:.2f}–{hi:.2f} y" if lo is not None and hi is not None else (f"{lo:.2f} y – not reached" if lo is not None else "not available")


def fmt_p(p: float) -> str:
    return "p < 0.001" if p < 0.001 else f"p = {p:.2g}"


def build_findings(stats: dict, headline_key: str, cox: dict, pre: dict, gy: dict, universe: dict, heat: dict | None = None) -> list[dict]:
    s = stats[headline_key]["summary"]
    w = s["weibull"]
    tier_mode = "startup" if headline_key.startswith("top") else "keyless"
    prov_u = [proof_ref("GET /v1/cryptocurrency/map", "data[].status, first_historical_data", "keyless", "map_active_sample.json"),
              proof_ref("GET /v3/cryptocurrency/quotes/latest", "data[].last_updated", "keyless", "quotes_latest_inactive_sample.json")]
    f = []
    med = s["median_years"]
    f.append({
        "id": "median_life",
        "title": "Median life of a listed coin" if tier_mode == "keyless" else "Median life of a Top-100 entrant",
        "value": f"{med:.1f} years" if med is not None else f"> {s['rmst_tau']:.0f} years",
        "detail": f"Kaplan–Meier over {s['n']:,} coins, {s['deaths']:,} deaths, {s['censored']:,} still alive (right-censored). 95% CI {ci_txt(s['median_ci'])}. Only {fmt_pct(s['s5'])} survive 5 years.",
        "provenance": prov_u,
    })
    verdict_txt = {"lindy": "Age protects: risk of death falls as a coin gets older (Lindy holds)", "aging": "Age hurts: risk of death rises with age (obsolescence)", "memoryless": "Age does not matter: no Lindy effect"}[w["verdict"]]
    f.append({
        "id": "lindy",
        "title": "The Lindy test (Weibull shape k)",
        "value": f"k = {w['k']:.2f}",
        "detail": f"{verdict_txt}. 95% bootstrap CI {w['k_ci'][0]:.2f}–{w['k_ci'][1]:.2f}; likelihood-ratio test vs k = 1: {fmt_p(w['lrt_p'])}.",
        "provenance": prov_u,
    })
    qa = s["q_a"]
    if qa.get("0") is not None and qa.get("5") is not None:
        f.append({
            "id": "first_year",
            "title": "Infant mortality vs. veteran mortality",
            "value": f"{fmt_pct(qa['0'])} vs {fmt_pct(qa['5'])}",
            "detail": "Probability of dying within the next 12 months for a newly listed coin vs. a coin that has already survived 5 years.",
            "provenance": prov_u,
        })
    if cox.get("validation"):
        v = cox["validation"]
        q = v.get("risk_quintiles") or []
        rank_txt = (f" The safest fifth of test coins had {fmt_pct(q[0]['observed'])} alive after {v['horizon']:.0f} years, the riskiest fifth {fmt_pct(q[-1]['observed'])}."
                    if len(q) == 5 else "")
        # "the ranking transfers" only when it does: C-index above chance and the risk quintiles ordered
        obs_q = [r.get("observed") for r in q]
        ordered = len(obs_q) == 5 and all(o is not None for o in obs_q) and obs_q[0] > obs_q[-1]
        transfers = v.get("c_index") is not None and v["c_index"] > 0.55 and ordered
        transfer_txt = " The ranking transfers." if transfers else " The ranking does not clearly transfer."
        beats = v["brier_3y"] is not None and v["brier_3y_null"] is not None and v["brier_3y"] < v["brier_3y_null"]
        if beats:
            level_txt = f" 3-year Brier score {v['brier_3y']:.3f} vs {v['brier_3y_null']:.3f} for the plain life table."
        else:
            obs = v.get("s_test_observed")
            level_txt = (f" The level does not transfer: history up to the cutoff implied {fmt_pct(v['s_train'])} {v['horizon']:.0f}-year survival,"
                         f" the test cohort managed {fmt_pct(obs) if obs is not None else 'n/a'}, so the 3-year Brier score ({v['brier_3y']:.3f})"
                         f" is worse than the plain life table's ({v['brier_3y_null']:.3f}). Newer vintages die faster; certificate odds use the full 2013–2026 table.")
        f.append({
            "id": "cox_validation",
            "title": "Out-of-sample model check",
            "value": f"C-index {v['c_index']:.2f}",
            "detail": f"Cox model trained on coins listed up to {v['train_cutoff']} (follow-up cut at the cutoff), scored on {v['n_test']:,} coins listed {v['test_window']}.{transfer_txt}{rank_txt}{level_txt}",
            "provenance": prov_u + [proof_ref("GET /v2/cryptocurrency/info", "category, tags", "keyless", "info_dead_coins_sample.json")],
        })
    if heat:
        h = 3
        cand = [(r["year"], r["n"], r["retention"][h - 1]) for r in heat["rows"] if r["n"] >= 100 and r["retention"][h - 1] is not None]
        if len(cand) >= 3:
            best = max(cand, key=lambda x: x[2])
            worst = min(cand, key=lambda x: x[2])
            f.append({
                "id": "vintage",
                "title": "Vintage matters",
                "value": f"{fmt_pct(worst[2])} vs {fmt_pct(best[2])}",
                "detail": f"{h}-year survival of coins listed in {worst[0]} ({worst[1]:,} coins) vs {best[0]} ({best[1]:,} coins), the worst and best listing years with at least 100 coins and {h} years of follow-up (Kaplan–Meier per vintage).",
                "data": {"horizon": h, "worst": {"year": int(worst[0]), "n": int(worst[1]), "s": worst[2]}, "best": {"year": int(best[0]), "n": int(best[1]), "s": best[2]}},
                "provenance": prov_u,
            })
    wc = pre["watchlist_counts"]
    f.append({
        "id": "zombies",
        "title": "Formally alive, economically dead",
        "value": f"{wc['zombie_profile']:,} of {wc['active_total']:,}",
        "detail": f"Active CMC listings that trade on ≤ 1 market pair with < $1,000 of 24h volume right now ({fmt_pct(wc['zombie_profile'] / max(1, wc['active_total']))}).",
        "provenance": [proof_ref("GET /v3/cryptocurrency/listings/latest", "data[].num_market_pairs, quote[].volume_24h", "keyless", "keyless_listings_latest_v3.json")],
    })
    mig = gy["counts"].get("migration", 0)
    mc = s.get("dropped", {}).get("migrations_censored", 0)
    f.append({
        "id": "graveyard",
        "title": "The graveyard",
        "value": f"{universe['dead_with_death_date']:,} dated deaths",
        "detail": f"{universe['total']:,} ids in the CMC registry: {universe['active']:,} active, {universe['inactive']:,} inactive, {universe['untracked']:,} untracked. {mig:,} dead coins carry a migration/rebrand notice; the {mc:,} with an identifiable successor are censored rather than counted as deaths by default.",
        "provenance": prov_u,
    })
    return f


# ------------------------------------------------------------------ twins
def universe_twins(uni: EventSet) -> dict:
    d = uni.df[uni.df.event == 1].copy()
    d["birth_year"] = [e.year + (e.month - 1) / 12.0 for e in d.entry_date]  # same as web scoring.ts
    d["a"] = 0.0
    d["rem"] = d.duration
    d["death_date"] = d.exit_date
    return dead_twins.build_index(d, dead_twins.UNIVERSE_FEATURES, "universe")


def snapshot_twins(coins, snaps, gdaily, dd) -> dict:
    weekly = snaps[snaps.cadence == "weekly"].copy()
    info = coins.set_index("cmc_id")
    cmap = dict(zip(pd.to_datetime(gdaily.metric_date).dt.date, gdaily.cycle_ratio_c)) if gdaily is not None else {}
    pts = []
    for cid, g in weekly[weekly.cmc_id.isin(dd.keys())].groupby("cmc_id"):
        cid = int(cid)
        if cid not in info.index:
            continue
        ci = info.loc[cid]
        birth = ci.birth_date or g.snapshot_date.min()
        death = dd[cid]
        g = g.sort_values("snapshot_date")
        last_age = -1.0
        for row in g.itertuples():
            age = (row.snapshot_date - birth).days / 365.25
            if age < 0 or age - last_age < 0.5:
                continue
            last_age = age
            mcap = row.market_cap_usd or 0
            pts.append({
                "cmc_id": cid, "name": ci["name"], "symbol": ci.symbol, "a": age, "rem": (death - row.snapshot_date).days / 365.25,
                "death_date": death, "log_rank": math.log(max(row.cmc_rank, 1)), "log_mcap": math.log1p(max(mcap, 0)),
                "log_turnover": min(3.0, max(-14.0, math.log(1e-6 + ((row.volume_24h_usd or 0) / mcap if mcap else 0)))), "log_pairs": math.log1p(row.num_market_pairs or 0),
                "is_token": int(pd.notna(row.platform_id)), "birth_c": cmap.get(birth, np.nan),
            })
    df = pd.DataFrame(pts)
    df = df[df.rem > 0]
    return dead_twins.build_index(df, dead_twins.SNAPSHOT_FEATURES, "snapshots")


def backtest_bundle(coins, snaps, dd) -> dict:
    monthly = snaps[snaps.cadence == "monthly"]
    jan = {}
    for d, g in monthly.groupby("snapshot_date"):
        if d.month == 1:
            jan[d] = g[["cmc_id", "cmc_rank", "price_usd", "market_cap_usd"]]
    last_m = max(monthly.snapshot_date)
    if last_m not in jan:
        jan[last_m] = monthly[monthly.snapshot_date == last_m][["cmc_id", "cmc_rank", "price_usd", "market_cap_usd"]]
    price_obs = snaps.dropna(subset=["price_usd"]).sort_values("snapshot_date")
    by_id = {int(c): (g.snapshot_date.values, g.price_usd.values) for c, g in price_obs.groupby("cmc_id")}

    def last_before(cid, d):
        v = by_id.get(int(cid))
        if v is None:
            return None
        i = np.searchsorted(v[0], d, side="right") - 1
        return (v[0][i], float(v[1][i])) if i >= 0 else None

    excluded = set(coins[coins.is_stable_or_wrapped].cmc_id.astype(int))
    today = coins[coins.is_active & ~coins.is_stable_or_wrapped & coins.cur_rank.notna()].sort_values("cur_rank").head(20)
    names = dict(zip(coins.cmc_id.astype(int), coins.symbol))
    return survivorship_bt.run_backtest(jan, last_before, dd, excluded, today.cmc_id.astype(int).tolist(), names)


def bump_bundle(coins, snaps, gdaily, dd) -> dict:
    monthly = snaps[(snaps.cadence == "monthly")]
    q_dates = sorted(d for d in monthly.snapshot_date.unique() if d.month in (1, 4, 7, 10))
    top = monthly[monthly.snapshot_date.isin(q_dates) & (monthly.cmc_rank <= 20)]
    ids = sorted(set(top.cmc_id.astype(int)))
    info = coins.set_index("cmc_id")
    piv = monthly[monthly.snapshot_date.isin(q_dates) & monthly.cmc_id.isin(ids)].pivot_table(index="cmc_id", columns="snapshot_date", values="cmc_rank", aggfunc="min")
    out = []
    for cid in ids:
        ranks = [None if pd.isna(piv.at[cid, d]) or piv.at[cid, d] > 60 else int(piv.at[cid, d]) for d in q_dates] if cid in piv.index else [None] * len(q_dates)
        ci = info.loc[cid] if cid in info.index else None
        dead = cid in dd
        status = "dead" if dead else ("alive" if ranks and ranks[-1] is not None and ranks[-1] <= 20 else "exited")
        out.append({"id": cid, "name": ci["name"] if ci is not None else str(cid), "symbol": ci.symbol if ci is not None else "", "ranks": ranks,
                    "status": status, "death_date": dd[cid].isoformat() if dead else None, "cause": ci.cause if (ci is not None and dead) else None})
    regimes = []
    if gdaily is not None and len(gdaily):
        g = gdaily.dropna(subset=["birth_regime"]).copy()
        g["metric_date"] = pd.to_datetime(g.metric_date).dt.date
        cur, start = None, None
        for d, reg in zip(g.metric_date, g.birth_regime):
            if reg != cur:
                if cur is not None:
                    regimes.append({"start": start.isoformat(), "end": d.isoformat(), "regime": cur})
                cur, start = reg, d
        if cur is not None:
            regimes.append({"start": start.isoformat(), "end": g.metric_date.iloc[-1].isoformat(), "regime": cur})
    return {"dates": [d.isoformat() for d in q_dates], "regimes": regimes, "coins": out}
