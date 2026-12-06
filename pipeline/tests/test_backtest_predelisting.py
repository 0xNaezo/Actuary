"""Survivorship backtest arithmetic and the zombie watchlist."""

from datetime import date

import numpy as np
import pandas as pd
import pytest

from actuary.analytics import pre_delisting as pdl
from actuary.analytics import survivorship_bt as bt


def _snap(rows):
    return pd.DataFrame(rows, columns=["cmc_id", "cmc_rank", "price_usd", "market_cap_usd"])


def test_year_returns_death_treatments():
    s0 = _snap([(1, 1, 10.0, 100.0), (2, 2, 5.0, 50.0)])
    s1 = _snap([(1, 1, 20.0, 200.0)])
    r = bt.year_returns(s0, s1, date(2021, 1, 1), {2: (date(2020, 6, 1), 1.0)}, {2: date(2020, 7, 1)}, [1, 2]).set_index("cmc_id")
    assert r.loc[1, "r_liq"] == 2.0 and r.loc[1, "r_zero"] == 2.0
    assert r.loc[2, "r_liq"] == pytest.approx(0.2) and r.loc[2, "r_zero"] == 0.0 and r.loc[2, "dead"]


def test_run_backtest_lookahead_beats_honest_when_losers_die():
    d0, d1, d2 = date(2019, 1, 1), date(2020, 1, 1), date(2021, 1, 1)
    jan = {
        d0: _snap([(1, 1, 1.0, 10.0), (2, 2, 1.0, 9.0), (3, 3, 1.0, 8.0)]),
        d1: _snap([(1, 1, 2.0, 20.0), (3, 2, 0.5, 4.0)]),
        d2: _snap([(1, 1, 4.0, 40.0), (3, 2, 0.5, 4.0)]),
    }
    deaths = {2: date(2019, 6, 1)}
    res = bt.run_backtest(jan, lambda c, d: (date(2019, 5, 1), 0.1) if c == 2 else None, deaths, set(), [1], {1: "A", 2: "B", 3: "C"}, starts=(2019,), top_n=3)
    s = res["series"]["2019|equal"]
    assert s["lookahead"][-1] == pytest.approx(40000)
    assert s["honest_zero"][-1] < s["honest_liquidation"][-1] < s["lookahead"][-1]
    assert s["premium_pp"] > 0
    assert res["by_year"][0]["dead_in_year"] == ["B"]


def test_backtest_excludes_stables():
    d0, d1 = date(2019, 1, 1), date(2020, 1, 1)
    jan = {d0: _snap([(9, 1, 1.0, 100.0), (1, 2, 1.0, 10.0)]), d1: _snap([(9, 1, 1.0, 100.0), (1, 2, 3.0, 30.0)])}
    res = bt.run_backtest(jan, lambda c, d: None, {}, {9}, [], {}, starts=(2019,), top_n=1)
    assert res["series"]["2019|equal"]["honest_liquidation"][-1] == pytest.approx(30000)


def test_death_profile_and_watchlist():
    dead = pd.DataFrame({"num_market_pairs": [0, 1, 1, 2, 3], "volume_24h_usd": [0, 10, 50, 500, 5000], "market_cap_usd": [1] * 5, "cmc_rank": [5000] * 5})
    prof = pdl.death_profile(dead)
    assert prof["pairs_median"] == 1 and prof["pairs_share_le1"] == 0.6 and prof["volume_share_lt_1k"] == 0.8
    active = pd.DataFrame({
        "cmc_id": [1, 2, 3], "name": ["Zombie", "Healthy", "Baby"], "symbol": ["Z", "H", "B"], "cmc_rank": [900, 10, 950],
        "num_market_pairs": [1, 300, 0], "volume_24h_usd": [5.0, 1e9, 0.0], "market_cap_usd": [1e4, 1e10, 1e3], "age_years": [3.0, 5.0, 0.2],
    })
    rows, counts = pdl.watchlist(active, dead, top=10, min_age=1.0)
    assert [r["id"] for r in rows] == [1, 2]  # the baby coin is too young to judge
    assert rows[0]["score"] > rows[1]["score"]
    assert counts["pairs_le1"] == 2 and counts["active_total"] == 3


def test_zombie_scores_range():
    dead = pd.DataFrame({"num_market_pairs": np.arange(10), "volume_24h_usd": np.arange(10) * 100.0})
    act = pd.DataFrame({"num_market_pairs": [0, 100], "volume_24h_usd": [0.0, 1e9]})
    s = pdl.zombie_scores(act, dead)
    assert s.iloc[0] == 1.0 and s.iloc[1] == 0.0
