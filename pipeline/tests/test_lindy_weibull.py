"""Weibull MLE recovers the shape parameter; the LRT and verdict behave."""

import numpy as np
import pytest
from lifelines import WeibullFitter

from actuary.analytics import lindy_weibull as lw


def sample(k, lam=3.0, n=4000, censor=8.0, seed=0):
    rng = np.random.default_rng(seed)
    t = lam * rng.weibull(k, n)
    c = rng.uniform(0, censor, n)
    return np.maximum(np.minimum(t, c), 1 / 365.25), (t <= c).astype(int)  # durations are >= 1 day in the pipeline


@pytest.mark.parametrize("k", [0.6, 1.0, 1.5])
def test_recovers_k(k):
    T, E = sample(k, seed=int(k * 10))
    kh, lam, _ = lw.weibull_mle(T, E)
    assert kh == pytest.approx(k, rel=0.06)
    assert lam == pytest.approx(3.0, rel=0.1)


def test_matches_lifelines_weibull():
    T, E = sample(0.7, seed=5)
    kh, lam, ll = lw.weibull_mle(T, E)
    wf = WeibullFitter().fit(T, E)
    assert kh == pytest.approx(wf.rho_, rel=1e-3)
    assert lam == pytest.approx(wf.lambda_, rel=1e-3)
    assert ll == pytest.approx(wf.log_likelihood_, rel=1e-6)


def test_profile_equals_full_loglik_at_mle():
    T, E = sample(1.3, seed=9)
    kh, lam, ll = lw.weibull_mle(T, E)
    assert ll == pytest.approx(lw.weibull_loglik(kh, lam, T, E), rel=1e-8)


def test_exponential_closed_form():
    T, E = sample(1.0, seed=2)
    lam0, ll0 = lw.exponential_loglik(T, E)
    assert lam0 == pytest.approx(T.sum() / E.sum())
    assert ll0 <= lw.weibull_mle(T, E)[2] + 1e-9


def test_lrt_rejects_for_lindy_data():
    T, E = sample(0.6, seed=11)
    fit = lw.lindy_test(T, E, n_boot=100)
    assert fit.lrt_p < 1e-6 and fit.verdict == "lindy" and fit.k_ci[1] < 1


def test_lrt_does_not_reject_exponential():
    T, E = sample(1.0, n=1500, seed=12)
    fit = lw.lindy_test(T, E, n_boot=100)
    assert fit.lrt_p > 0.01 and fit.verdict == "memoryless"


def test_aging_verdict():
    T, E = sample(1.6, seed=13)
    assert lw.lindy_test(T, E, n_boot=100).verdict == "aging"


def test_bootstrap_ci_brackets_truth():
    T, E = sample(0.8, n=3000, seed=21)
    lo, hi = lw.bootstrap_k(T, E, n_boot=200)
    assert lo < 0.8 < hi


def test_bootstrap_deterministic_with_seed():
    T, E = sample(0.8, n=500, seed=4)
    assert lw.bootstrap_k(T, E, n_boot=50, seed=42) == lw.bootstrap_k(T, E, n_boot=50, seed=42)


def test_verdict_rules():
    assert lw.verdict_for((0.5, 0.7), 0.001) == "lindy"
    assert lw.verdict_for((1.2, 1.4), 0.001) == "aging"
    assert lw.verdict_for((0.9, 1.1), 0.3) == "memoryless"
    assert lw.verdict_for((0.5, 0.7), 0.2) == "memoryless"


def test_smoothed_hazard_decreases_for_k_below_one():
    T, E = sample(0.5, n=20000, censor=20, seed=31)
    h = lw.smoothed_hazard(T, E, ages=[0.5, 2.0, 6.0])
    assert h["h"][0] > h["h"][1] > h["h"][2] > 0
    assert all(lo <= x <= hi for x, lo, hi in zip(h["h"], h["lo"], h["hi"]))


def test_smoothed_hazard_flat_for_exponential():
    T, E = sample(1.0, lam=2.0, n=40000, censor=30, seed=32)
    h = lw.smoothed_hazard(T, E, ages=[1.0, 3.0, 5.0])
    assert h["h"][0] == pytest.approx(0.5, rel=0.12) and h["h"][2] == pytest.approx(0.5, rel=0.2)


def test_weibull_survival_and_hazard_shapes():
    assert lw.weibull_survival([0], 0.7, 2)[0] == 1.0
    h = lw.weibull_hazard([0.5, 1, 2], 0.7, 2)
    assert h[0] > h[1] > h[2]


def test_needs_events():
    with pytest.raises(ValueError):
        lw.lindy_test([1, 2, 3], [0, 0, 1])


def test_to_json_keys():
    T, E = sample(0.9, n=400, seed=8)
    d = lw.lindy_test(T, E, n_boot=20).to_json()
    assert {"k", "k_ci", "lambda", "lrt_p", "verdict"} <= set(d)
