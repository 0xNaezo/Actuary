"""Event construction: league entry, confirmed rank exit, economic death, universe censoring."""

from datetime import date

import numpy as np
import pandas as pd
import pytest

from actuary.transform import build_events as be

FREEZE = date(2026, 12, 6)


def test_league_entry_requires_persistence():
    ranks = np.array([150, 90, 120, 95, 80, 70])
    assert be.league_entry(None, ranks, 100, persistence=2) == 3
    assert be.league_entry(None, ranks, 100, persistence=1) == 1
    assert be.league_entry(None, np.array([np.nan, 200.0]), 100) is None


def test_rank_exit_needs_confirmation():
    ranks = np.array([50] * 5 + [150] * 10 + [50] * 3 + [150] * 60, dtype=float)
    assert be.rank_exit(ranks, 0, 100, confirm=52) == 18  # the 10-week dip is not an exit
    assert be.rank_exit(ranks[:40], 0, 100, confirm=52) is None  # censored: not yet confirmed


def test_rank_exit_counts_missing_as_out():
    ranks = np.array([10.0] * 3 + [np.nan] * 60)
    assert be.rank_exit(ranks, 0, 100, confirm=52) == 3


def test_economic_death_with_and_without_recovery():
    n = 120
    p = np.ones(n) * 100.0
    p[10:] = 3.0  # -97%
    assert be.economic_death(p, 0, confirm=52) == 10
    q = p.copy()
    q[30] = 7.0  # 2.3x the window minimum => recovery, not a death at week 10
    assert be.economic_death(q, 0, confirm=52) != 10
    assert be.economic_death(p[:40], 0, confirm=52) is None  # not confirmable yet


def test_economic_death_counts_a_further_decline_as_no_recovery():
    # crash 96%, then bleed 2% a week: the window's high (its first week) is far above its low,
    # but the coin never bounces 2x off any low it has reached, so it is dead at the crash
    n = 140
    p = np.ones(n) * 100.0
    p[10:] = 4.0 * 0.98 ** np.arange(n - 10)
    assert be.economic_death(p, 0, confirm=52) == 10
    # a coin that steps down again is dead at the first step, not at the second
    s = np.ones(n) * 100.0
    s[10:] = 4.0
    s[40:] = 1.0
    assert be.economic_death(s, 0, confirm=52) == 10


def _coins():
    rows = [
        # id, active, birth, death, stable, mig_verified, mig_auto, traded
        (1, True, date(2018, 1, 1), None, False, False, False, True),
        (2, False, date(2018, 1, 1), date(2020, 1, 1), False, False, False, True),
        (3, False, date(2019, 1, 1), date(2021, 1, 1), False, True, False, True),
        (4, True, date(2020, 1, 1), None, True, False, False, True),
        (5, False, date(2020, 1, 1), None, False, False, False, True),  # dead without death date
        (6, True, date(2021, 1, 1), None, False, False, False, False),  # never traded
        (7, False, date(2022, 1, 1), date(2021, 1, 1), False, False, False, True),  # death before birth
    ]
    df = pd.DataFrame(rows, columns=["cmc_id", "is_active", "birth_date", "death_date", "is_stable_or_wrapped", "migration_verified", "migration_auto", "ever_traded"])
    df["death_date"] = df.death_date.astype(object).where(df.death_date.notna(), None)
    df["dq_death_before_birth"] = df.cmc_id.eq(7)
    df["name"] = "c" + df.cmc_id.astype(str)
    df["symbol"] = df.name.str.upper()
    df["is_token"] = True
    df["infinite_supply"] = False
    df["is_mineable"] = False
    df["boom_index"] = [0.95, 0.4, 0.7, 0.7, 0.7, 0.7, 0.7]
    df["boom_regime"] = "Normal"
    df["platform_group"] = ["Ethereum", "Native", "BNB", "Solana", "Base", "Other", "Other"]
    df["category"] = "token"
    df["cause"] = "x"
    df["notice_class"] = "none"
    return df


def test_universe_events_censoring_and_drops():
    es = be.universe_events(_coins(), excl_mig=True, excl_stables=True, freeze=FREEZE)
    d = es.df.set_index("cmc_id")
    assert set(d.index) == {1, 2, 3}
    assert d.loc[1, "event"] == 0 and d.loc[1, "exit_date"] == FREEZE
    assert d.loc[2, "event"] == 1 and d.loc[2, "duration"] == pytest.approx(730 / 365.25)
    assert d.loc[3, "event"] == 0  # migration censored
    assert es.dropped["never_traded"] == 1 and es.dropped["dead_without_death_date"] == 1
    assert es.dropped["death_before_birth"] == 1 and es.dropped["migrations_censored"] == 1
    assert d.loc[1, "boom_birth"] == 1 and d.loc[2, "lull_birth"] == 1
    assert d.loc[1, "platform_Ethereum"] == 1 and d.loc[2, ["platform_" + p for p in be.PLATFORMS]].sum() == 0


def test_universe_events_include_migrations_and_stables():
    es = be.universe_events(_coins(), excl_mig=False, excl_stables=False, freeze=FREEZE)
    d = es.df.set_index("cmc_id")
    assert set(d.index) == {1, 2, 3, 4}
    assert d.loc[3, "event"] == 1
    assert es.key == "all|hard|m0|s0"


def test_variant_key():
    assert be.variant_key("top100", "rank", True, False) == "top100|rank|m1|s0"
