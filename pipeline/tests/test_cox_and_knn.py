"""Cox PH recovers a known hazard ratio; temporal validation scores the right direction;
cycle ratio, regimes, log-rank and the dead-twin lookup behave."""

from datetime import date, timedelta

import numpy as np
import pandas as pd
import pytest

from actuary.analytics import cox_vintage as cv
from actuary.analytics import dead_twins as dt


def synth_cox(n=3000, beta=0.7, seed=0, start=date(2016, 1, 1), freeze=date(2026, 12, 6)):
    rng = np.random.default_rng(seed)
    x = rng.integers(0, 2, n)
    z = rng.normal(0, 1, n)
    rate = 0.25 * np.exp(beta * x + 0.0 * z)
    t = rng.exponential(1 / rate)
    entry = [start + timedelta(days=int(d)) for d in rng.integers(0, 365 * 8, n)]
    rows = []
    for e, ti, xi, zi in zip(entry, t, x, z):
        death = e + timedelta(days=int(ti * 365.25))
        if death <= freeze:
            exit_d, ev = death, 1
        else:
            exit_d, ev = freeze, 0
        rows.append({"entry_date": e, "exit_date": exit_d, "event": ev, "duration": max(1, (exit_d - e).days) / 365.25, "x": xi, "z": zi})
    return pd.DataFrame(rows)


def test_cox_recovers_hr():
    df = synth_cox()
    cph = cv.fit_cox(df, ["x", "z"])
    tab = {r["name"]: r for r in cv.cox_table(cph, df)}
    assert tab["x"]["hr"] == pytest.approx(np.exp(0.7), rel=0.12)
    assert tab["x"]["hr_lo"] < np.exp(0.7) < tab["x"]["hr_hi"]
    assert tab["z"]["hr_lo"] < 1 < tab["z"]["hr_hi"]
    assert "ph_p" in tab["x"]


def test_fit_cox_drops_constant_columns():
    df = synth_cox(n=500)
    df["const"] = 1
    cph = cv.fit_cox(df, ["x", "const"])
    assert list(cph.params_.index) == ["x"]


def test_baseline_curve_monotone():
    cph = cv.fit_cox(synth_cox(n=800), ["x"])
    b = cv.baseline_curve(cph, step=0.5, t_end=5)
    assert b["s0"][0] <= 1 and all(y <= x + 1e-12 for x, y in zip(b["s0"], b["s0"][1:]))


def test_temporal_validation_concordance_direction():
    df = synth_cox(n=4000, beta=1.2, seed=3)
    res = cv.temporal_validation(df, ["x"], cutoff=date(2020, 12, 31), test_start=date(2021, 1, 1), test_end=date(2022, 12, 31))
    assert res is not None
    assert res["c_index"] > 0.55  # higher hazard must rank as shorter life
    assert res["brier_3y"] <= res["brier_3y_null"] + 1e-6
    q = res["risk_quintiles"]
    assert [x["quintile"] for x in q] == [1, 2, 3, 4, 5]
    assert q[0]["observed"] > q[-1]["observed"]  # lowest predicted risk survives best
    assert q[0]["predicted"] > q[-1]["predicted"]
    assert 0 <= res["s_test_predicted_mean"] <= 1 and 0 <= res["s_train"] <= 1


def test_temporal_validation_no_lookahead():
    df = synth_cox(n=2000, seed=4)
    cut = date(2020, 12, 31)
    res = cv.temporal_validation(df, ["x"], cutoff=cut)
    assert res["n_train"] == int((df.entry_date <= cut).sum())


def test_temporal_validation_needs_test_events():
    df = synth_cox(n=1000, seed=6)
    late = df.entry_date >= date(2022, 1, 1)
    df.loc[late, "event"] = 0
    assert cv.temporal_validation(df, ["x"]) is None


def test_logrank_detects_difference():
    df = synth_cox(n=2000, beta=0.8, seed=5)
    assert cv.logrank(df, "x")["p"] < 1e-6
    assert np.isnan(cv.logrank(df.assign(g=1), "g")["p"])


def test_cycle_ratio_and_regimes():
    idx = pd.date_range("2020-01-01", periods=800, freq="D")
    s = pd.Series(np.concatenate([np.linspace(1, 10, 400), np.linspace(10, 3, 400)]), index=idx)
    c = cv.cycle_ratio(s)
    assert c.iloc[399] == pytest.approx(1.0)
    assert c.iloc[-1] == pytest.approx(s.iloc[-1] / s.iloc[-365:].max(), rel=1e-9)  # trailing 365 days only
    assert (c <= 1).all() and (c > 0).all()
    assert cv.regime_of(0.95) == "Euphoria" and cv.regime_of(0.3) == "Winter" and cv.regime_of(0.7) == "Transition"
    assert cv.regime_of(None) is None and cv.regime_of(float("nan")) is None


def _points():
    return pd.DataFrame({
        "cmc_id": [1, 2, 3, 4], "name": list("ABCD"), "symbol": list("abcd"),
        "a": [0.0] * 4, "rem": [0.5, 2.0, 3.0, 5.0], "death_date": ["2020-01-01"] * 4,
        "f1": [0.0, 1.0, 2.0, 10.0], "f2": [1.0, 1.0, 0.0, 0.0],
    })


def test_robust_scaler_handles_constant():
    center, scale = dt.robust_scaler(np.array([[1.0, 5.0], [1.0, 6.0], [1.0, 7.0]]))
    assert scale[0] == 1.0 and center[1] == 6.0


def test_twins_universe_filters_by_remaining_life():
    idx = dt.build_index(_points(), [("f1", "F1", 1.0), ("f2", "F2", 1.0)], tier="universe")
    out = dt.query(idx, np.array([1.0, 1.0]), age=1.0, k=3)
    ids = [p["id"] for p in out]
    assert 1 not in ids  # died at 0.5y: younger than the query coin
    assert ids[0] == 2  # exact feature match
    assert all(a["distance"] <= b["distance"] for a, b in zip(out, out[1:]))


def test_twins_snapshot_age_window_and_dedupe():
    pts = pd.DataFrame({
        "cmc_id": [7, 7, 8], "name": ["X", "X", "Y"], "symbol": ["x", "x", "y"], "a": [1.0, 1.1, 3.0], "rem": [1, 0.9, 2],
        "death_date": ["2021-01-01"] * 3, "f1": [0.0, 0.1, 0.0],
    })
    idx = dt.build_index(pts, [("f1", "F1", 1.0)], tier="snapshots")
    out = dt.query(idx, np.array([0.0]), age=1.0, k=3)
    assert [p["id"] for p in out] == [7]
