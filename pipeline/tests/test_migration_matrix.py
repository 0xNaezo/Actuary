"""Rank migration matrices: stochastic rows, absorbing Dead, Wilson bands, memory test."""

from datetime import date

import numpy as np
import pandas as pd
import pytest

from actuary.analytics import migration_matrix as mm


def test_rank_state_bounds():
    assert [mm.rank_state(r) for r in (1, 10, 11, 50, 51, 100, 101, 250, 251, 1000, 1001)] == [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5]
    assert mm.rank_state(None) == 5 and mm.rank_state(5, dead=True) == mm.DEAD


def test_rows_sum_to_one_and_dead_absorbing():
    rng = np.random.default_rng(0)
    pairs = [(int(a), int(b)) for a, b in zip(rng.integers(0, 6, 500), rng.integers(0, 7, 500))]
    P = mm.matrix_from_counts(mm.counts_from_pairs(pairs))
    assert np.allclose(P.sum(axis=1), 1)
    assert P[mm.DEAD, mm.DEAD] == 1 and P[mm.DEAD, :mm.DEAD].sum() == 0


def test_empty_row_is_identity():
    P = mm.matrix_from_counts(mm.counts_from_pairs([(0, 1)]))
    assert P[3, 3] == 1


def test_wilson_bands_bracket_point_estimate():
    C = mm.counts_from_pairs([(0, 0)] * 8 + [(0, 1)] * 2 + [(2, 6)] * 3)
    P = mm.matrix_from_counts(C)
    lo, hi = mm.wilson_bands(C)
    assert np.all(lo <= P + 1e-12) and np.all(P <= hi + 1e-12)


def test_memory_test_zero_for_markov_chain():
    C = mm.counts_from_pairs([(0, 0)] * 9 + [(0, 6)] + [(1, 1)] * 5 + [(1, 6)] * 5)
    P1 = mm.matrix_from_counts(C)
    res = mm.memory_test(P1, np.linalg.matrix_power(P1, 3))
    assert res["frobenius"] == pytest.approx(0, abs=1e-12)


def test_memory_test_detects_sticky_leaders():
    P1 = mm.matrix_from_counts(mm.counts_from_pairs([(0, 0)] * 6 + [(0, 1)] * 4 + [(1, 1)] * 5 + [(1, 0)] * 5))
    P3 = np.linalg.matrix_power(P1, 3).copy()
    P3[0] = 0
    P3[0, 0] = 1  # leaders never leave over 3 years
    assert mm.memory_test(P1, P3)["diag_gap"][0] > 0


def test_add_months():
    assert mm.add_months(date(2020, 11, 1), 3) == date(2021, 2, 1)


def test_transition_pairs_dead_vs_deep():
    panel = pd.DataFrame({
        "snapshot_date": [date(2020, 1, 1)] * 3 + [date(2021, 1, 1)],
        "cmc_id": [1, 2, 3, 1], "cmc_rank": [5, 60, 300, 20],
    })
    pairs = mm.transition_pairs(panel, {2: date(2020, 6, 1)}, 12)
    assert sorted(pairs) == sorted([(0, 1), (2, mm.DEAD), (4, 5)])


def test_comeback_rate():
    weeks = [date(2015, 1, 4) + pd.Timedelta(weeks=i) for i in range(200)]
    rows = []
    for i, d in enumerate(weeks):
        rows.append((d, 1, 10 if (i < 20 or i >= 100) else 500))  # leaves 80 weeks, comes back
        rows.append((d, 2, 50 if i < 20 else 800))  # leaves for good
    w = pd.DataFrame(rows, columns=["snapshot_date", "cmc_id", "cmc_rank"])
    rate, k, n = mm.comeback_rate(w)
    assert (k, n) == (1, 2) and rate == 0.5
