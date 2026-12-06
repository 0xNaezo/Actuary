"""Kaplan-Meier, Greenwood, medians, RMST against hand calculations and lifelines."""

import numpy as np
import pytest
from lifelines import KaplanMeierFitter
from lifelines.utils import restricted_mean_survival_time

from actuary.analytics import kaplan_meier as km

# Classic textbook example (Kleinbaum): 6 deaths among 10 subjects
T = np.array([6, 6, 6, 7, 10, 13, 16, 22, 23, 6, 9, 10, 11, 17, 19, 20, 25, 32, 32, 34, 35], dtype=float)
E = np.array([1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])


def test_hand_computed_steps():
    res = km.km_fit([1, 2, 2, 3, 4], [1, 1, 0, 1, 0])
    # S(1)=4/5, S(2)=4/5*3/4=0.6, S(3)=0.6*1/2=0.3
    assert np.allclose(km.km_eval(res, [0.5, 1, 2, 3, 10]), [1.0, 0.8, 0.6, 0.3, 0.3])


def test_matches_lifelines_survival():
    res = km.km_fit(T, E)
    kmf = KaplanMeierFitter().fit(T, E)
    grid = np.linspace(0, 35, 71)
    assert np.allclose(km.km_eval(res, grid), kmf.survival_function_at_times(grid).values, atol=1e-12)


def test_loglog_ci_matches_lifelines():
    res = km.km_fit(T, E)
    kmf = KaplanMeierFitter().fit(T, E)
    ci = kmf.confidence_interval_survival_function_
    for t in [6, 10, 16, 23]:
        lo, hi = km.km_band(res, t)
        row = ci[ci.index <= t].iloc[-1]
        assert lo[0] == pytest.approx(row.iloc[0], abs=1e-6)
        assert hi[0] == pytest.approx(row.iloc[1], abs=1e-6)


def test_ci_inside_unit_interval_and_brackets_s():
    rng = np.random.default_rng(1)
    t = rng.exponential(2, 500)
    e = (rng.random(500) < 0.7).astype(int)
    res = km.km_fit(t, e)
    assert np.all((res.lo >= 0) & (res.hi <= 1) & (res.lo <= res.s + 1e-12) & (res.s <= res.hi + 1e-12))


def test_greenwood_variance_formula():
    res = km.km_fit([1, 2, 3, 4], [1, 1, 1, 1])
    # after t=1: d/(n(n-d)) = 1/(4*3)
    assert res.greenwood[1] == pytest.approx(1 / 12)


def test_median_matches_lifelines():
    res = km.km_fit(T, E)
    med, lo, hi = km.km_median(res)
    kmf = KaplanMeierFitter().fit(T, E)
    assert med == pytest.approx(kmf.median_survival_time_)
    assert lo is not None and lo <= med
    assert hi is None or hi >= med
    # the band itself: lifelines' pointwise CI crosses 0.5 at the same places
    ci = kmf.confidence_interval_survival_function_
    assert lo == pytest.approx(ci.index[(ci.iloc[:, 0] <= 0.5).values][0])


def test_median_not_reached():
    res = km.km_fit([1, 2, 3, 4, 5], [1, 0, 0, 0, 0])
    assert km.km_median(res)[0] is None


def test_rmst_matches_lifelines():
    res = km.km_fit(T, E)
    kmf = KaplanMeierFitter().fit(T, E)
    for tau in (10, 20, 30):
        assert km.rmst(res, tau)[0] == pytest.approx(restricted_mean_survival_time(kmf, t=tau), rel=1e-9)


def test_rmst_no_deaths_equals_tau():
    res = km.km_fit([5, 6, 7], [0, 0, 0])
    area, se = km.rmst(res, 4)
    assert area == pytest.approx(4) and se == 0


def test_rmst_se_positive_with_deaths():
    assert km.rmst(km.km_fit(T, E), 20)[1] > 0


def test_conditional_survival():
    res = km.km_fit([1, 2, 3, 4], [1, 1, 1, 0])
    assert km.conditional_survival(res, 1, 1) == pytest.approx(km.km_eval(res, 2)[0] / km.km_eval(res, 1)[0])
    assert km.conditional_survival(res, 10, 1) is None


def test_remaining_life_exponential():
    rng = np.random.default_rng(3)
    t = rng.exponential(2.0, 20000)
    res = km.km_fit(t, np.ones_like(t, dtype=int))
    # memoryless: e(a) ~ mean (2.0) restricted to horizon 10
    assert km.remaining_life(res, 1.0, 10.0) == pytest.approx(2.0 * (1 - np.exp(-5)), rel=0.05)


def test_life_table_counts_and_wilson():
    rows = km.life_table([0.5, 1.5, 1.7, 2.5, 3.0], [1, 1, 0, 1, 0], max_age=3)
    assert rows[0]["at_risk"] == 5 and rows[0]["deaths"] == 1
    assert rows[1]["censored"] == 1
    for r in rows:
        assert 0 <= r["q_lo"] <= r["q"] <= r["q_hi"] <= 1


def test_wilson_edges():
    assert km.wilson(0, 10)[0] == 0.0
    assert km.wilson(10, 10)[1] == pytest.approx(1.0)
    assert km.wilson(0, 0) == (0.0, 1.0)


def test_curve_on_grid_monotone_and_at_risk():
    res = km.km_fit(T, E)
    c = km.curve_on_grid(res, step=0.5)
    assert all(b <= a for a, b in zip(c["s"], c["s"][1:]))
    assert c["at_risk"][0] == len(T)
    assert all(b <= a for a, b in zip(c["at_risk"], c["at_risk"][1:]))


@pytest.mark.parametrize("bad", [([], []), ([1, -1], [1, 1]), ([1, np.inf], [1, 0])])
def test_invalid_input(bad):
    with pytest.raises(ValueError):
        km.km_fit(*bad)
