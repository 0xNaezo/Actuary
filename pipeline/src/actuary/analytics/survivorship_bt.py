"""Survivorship-bias premium: an honest point-in-time Top-20 (bought every 1 January from the real
historical ranking, dead coins included) vs the naive look-ahead Top-20 (today's winners projected
back in time). Two transparent treatments of coins that die inside a holding year:
liquidation at the last recorded price, or a 100% write-off."""

from __future__ import annotations

from datetime import date

import numpy as np
import pandas as pd


def _weights(df: pd.DataFrame, weighting: str) -> np.ndarray:
    if weighting == "cap":
        w = df.market_cap_usd.fillna(0).clip(lower=0).values.astype(float)
        return w / w.sum() if w.sum() > 0 else np.full(len(df), 1 / len(df))
    return np.full(len(df), 1 / len(df))


def year_returns(
    snap_start: pd.DataFrame,
    snap_end: pd.DataFrame,
    end_date: date,
    last_price: dict[int, tuple[date, float]],
    death_dates: dict[int, date],
    ids: list[int],
) -> pd.DataFrame:
    """Per-coin gross return between two snapshots under both death treatments."""
    start = snap_start.set_index("cmc_id")
    end = snap_end.set_index("cmc_id")
    rows = []
    for cid in ids:
        if cid not in start.index:
            continue
        p0 = start.at[cid, "price_usd"]
        if not (p0 and p0 > 0):
            continue
        dead = cid in death_dates and death_dates[cid] <= end_date
        if cid in end.index and end.at[cid, "price_usd"] and end.at[cid, "price_usd"] > 0:
            p1 = float(end.at[cid, "price_usd"])
            r_liq = r_zero = p1 / p0
        else:
            lp = last_price.get(cid)
            r_liq = (lp[1] / p0) if lp and lp[1] and lp[0] <= end_date else 0.0
            r_zero = 0.0 if dead else r_liq
        rows.append({"cmc_id": cid, "r_liq": r_liq, "r_zero": r_zero, "dead": dead, "market_cap_usd": start.at[cid, "market_cap_usd"]})
    return pd.DataFrame(rows)


def run_backtest(
    jan: dict[date, pd.DataFrame],
    last_price_before: callable,
    death_dates: dict[int, date],
    excluded: set[int],
    lookahead_ids: list[int],
    names: dict[int, str],
    starts: list[int] = (2014, 2016, 2018, 2021),
    top_n: int = 20,
) -> dict:
    """jan: ordered snapshot dates (1 Jan of each year + final partial date) -> snapshot frame
    (cmc_id, cmc_rank, price_usd, market_cap_usd). last_price_before(cid, d) -> (date, price)."""
    dates = sorted(jan)
    periods = []
    for d0, d1 in zip(dates[:-1], dates[1:]):
        s0 = jan[d0]
        honest_ids = [int(c) for c in s0.sort_values("cmc_rank").cmc_id if int(c) not in excluded][:top_n]
        la_ids = [c for c in lookahead_ids if c in set(s0.cmc_id.astype(int))]
        lp = {c: last_price_before(c, d1) for c in honest_ids + la_ids}
        lp = {c: v for c, v in lp.items() if v is not None}
        per = {}
        for label, ids in (("honest", honest_ids), ("lookahead", la_ids)):
            r = year_returns(s0, jan[d1], d1, lp, death_dates, ids)
            per[label] = r
        periods.append((d0, d1, per))
    series = {}
    for start in starts:
        for weighting in ("equal", "cap"):
            sel = [p for p in periods if p[0].year >= start]
            if not sel:
                continue
            v = {"honest_liquidation": [10000.0], "honest_zero": [10000.0], "lookahead": [10000.0]}
            ds = [sel[0][0].isoformat()]
            for d0, d1, per in sel:
                h, la = per["honest"], per["lookahead"]
                gh_liq = float(np.dot(_weights(h, weighting), h.r_liq)) if len(h) else 1.0
                gh_zero = float(np.dot(_weights(h, weighting), h.r_zero)) if len(h) else 1.0
                gla = float(np.dot(_weights(la, weighting), la.r_liq)) if len(la) else 1.0
                v["honest_liquidation"].append(v["honest_liquidation"][-1] * gh_liq)
                v["honest_zero"].append(v["honest_zero"][-1] * gh_zero)
                v["lookahead"].append(v["lookahead"][-1] * gla)
                ds.append(d1.isoformat())
            years = (sel[-1][1] - sel[0][0]).days / 365.25
            cagr = {k: (vals[-1] / vals[0]) ** (1 / years) - 1 if years > 0 and vals[-1] > 0 else -1.0 for k, vals in v.items()}
            series[f"{start}|{weighting}"] = {
                "dates": ds,
                **{k: [round(x, 2) for x in vals] for k, vals in v.items()},
                "cagr": {k: round(x, 5) for k, x in cagr.items()},
                "premium_pp": round(100 * (cagr["lookahead"] - cagr["honest_liquidation"]), 2),
            }
    by_year = []
    for d0, d1, per in periods:
        h, la = per["honest"], per["lookahead"]
        by_year.append(
            {
                "year": d0.year,
                "honest_liquidation": round(float(h.r_liq.mean() - 1), 5) if len(h) else None,
                "honest_zero": round(float(h.r_zero.mean() - 1), 5) if len(h) else None,
                "lookahead": round(float(la.r_liq.mean() - 1), 5) if len(la) else None,
                "dead_in_year": [names.get(int(c), str(c)) for c in h[h.dead].cmc_id] if len(h) else [],
            }
        )
    return {"starts": list(starts), "weightings": ["equal", "cap"], "series": series, "by_year": by_year}
