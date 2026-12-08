"""Vintage effect: birth regimes, log-rank tests and a Cox proportional-hazards model with
out-of-sample temporal validation (train on entries before a cutoff with follow-up truncated at
the cutoff, score the next vintages 3 years ahead: Harrell's C and Brier score)."""

from __future__ import annotations

import logging

import warnings
from datetime import date

import numpy as np
import pandas as pd
from lifelines import CoxPHFitter
from lifelines.statistics import multivariate_logrank_test, proportional_hazard_test
from lifelines.utils import concordance_index

from ..config import EUPHORIA_C, WINTER_C
from .kaplan_meier import km_eval, km_fit

LABELS = {
    "is_token": "Token (vs native coin)",
    "platform_Ethereum": "Ethereum token (vs native)",
    "platform_BNB": "BNB Chain token (vs native)",
    "platform_Solana": "Solana token (vs native)",
    "platform_Base": "Base token (vs native)",
    "platform_Other": "Other-chain token (vs native)",
    "infinite_supply": "Infinite supply",
    "is_mineable": "Mineable (PoW)",
    "boom_birth": "Born in a listing boom (≥ 0.9)",
    "lull_birth": "Born in a listing lull (≤ 0.5)",
    "boom_index": "Listing-boom index at birth (0–1)",
    "birth_euphoria": "Entered in Euphoria (c ≥ 0.90)",
    "birth_winter": "Entered in Crypto Winter (c ≤ 0.50)",
    "log_entry_rank": "log(entry rank)",
    "log_pairs_entry": "log(1 + market pairs at entry)",
    "log_turnover_entry": "log(volume / market cap at entry)",
}


def cycle_ratio(mcap: pd.Series, window_days: int = 365) -> pd.Series:
    """c(t) = mcap(t) / max mcap over the trailing 365 days (daily index)."""
    s = mcap.sort_index().astype(float)
    roll = s.rolling(f"{window_days}D", min_periods=1).max()
    return (s / roll).clip(upper=1.0)


def regime_of(c: float | None) -> str | None:
    if c is None or not np.isfinite(c):
        return None
    if c >= EUPHORIA_C:
        return "Euphoria"
    if c <= WINTER_C:
        return "Winter"
    return "Transition"


def logrank(df: pd.DataFrame, group_col: str, duration_col: str = "duration", event_col: str = "event") -> dict:
    d = df.dropna(subset=[group_col])
    if d[group_col].nunique() < 2:
        return {"grouping": group_col, "chi2": float("nan"), "df": 0, "p": float("nan")}
    res = multivariate_logrank_test(d[duration_col], d[group_col], d[event_col])
    return {"grouping": group_col, "chi2": float(res.test_statistic), "df": int(res.degrees_of_freedom), "p": float(res.p_value)}


def fit_cox(df: pd.DataFrame, covariates: list[str], penalizer: float = 0.01) -> CoxPHFitter:
    cols = [c for c in covariates if c in df.columns and df[c].std(ddof=0) > 0]
    cph = CoxPHFitter(penalizer=penalizer)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        cph.fit(df[cols + ["duration", "event"]], duration_col="duration", event_col="event", robust=False)
    return cph


def cox_table(cph: CoxPHFitter, df: pd.DataFrame | None = None, ph_test: bool = True) -> list[dict]:
    s = cph.summary
    ph = {}
    if ph_test and df is not None:
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                sample = df.sample(min(len(df), 8000), random_state=42) if len(df) > 8000 else df
                res = proportional_hazard_test(cph, sample[list(cph.params_.index) + ["duration", "event"]], time_transform="rank")
                ph = {str(k if not isinstance(k, tuple) else k[0]): float(v) for k, v in res.summary["p"].items()}
        except Exception as exc:  # pragma: no cover - diagnostic only, never blocks the export
            logging.getLogger("actuary.cox").warning("Schoenfeld test skipped: %s: %s", type(exc).__name__, exc)
            ph = {}
    out = []
    for name, row in s.iterrows():
        out.append(
            {
                "name": name,
                "label": LABELS.get(name, name),
                "beta": float(row["coef"]),
                "se": float(row["se(coef)"]),
                "hr": float(row["exp(coef)"]),
                "hr_lo": float(row["exp(coef) lower 95%"]),
                "hr_hi": float(row["exp(coef) upper 95%"]),
                "p": float(row["p"]),
                "mean": float(cph._norm_mean[name]),
                **({"ph_p": ph[name]} if name in ph else {}),
            }
        )
    return out


def baseline_curve(cph: CoxPHFitter, step: float = 0.05, t_end: float = 14.0) -> dict:
    bs = cph.baseline_survival_
    t = bs.index.values.astype(float)
    s0 = bs.iloc[:, 0].values.astype(float)
    grid = np.round(np.arange(0, min(t_end, t.max()) + 1e-9, step), 4)
    idx = np.clip(np.searchsorted(t, grid, side="right") - 1, 0, len(t) - 1)
    vals = np.where(grid < t[0], 1.0, s0[idx])
    return {"t": grid.tolist(), "s0": np.round(vals, 6).tolist()}


def temporal_validation(
    df: pd.DataFrame,
    covariates: list[str],
    cutoff: date = date(2021, 12, 31),
    test_start: date = date(2022, 1, 1),
    test_end: date = date(2023, 11, 30),
    freeze: date | None = None,
    horizon: float = 3.0,
) -> dict | None:
    """df needs entry_date, exit_date (date), event, duration and the covariates."""
    train = df[df.entry_date <= cutoff].copy()
    if len(train) < 50:
        return None
    # administrative censoring at the cutoff => no look-ahead into the test period
    cut = pd.Timestamp(cutoff)
    exit_ts = pd.to_datetime(train.exit_date)
    after = exit_ts > cut
    train.loc[after, "event"] = 0
    train.loc[after, "duration"] = np.maximum((cut - pd.to_datetime(train.loc[after, "entry_date"])).dt.days, 1) / 365.25
    test = df[(df.entry_date >= test_start) & (df.entry_date <= test_end)].copy()
    if len(test) < 30 or train.event.sum() < 10 or test.event.sum() < 5:
        return None  # too few events to score concordance honestly
    cph = fit_cox(train, covariates)
    cols = list(cph.params_.index)
    risk = cph.predict_partial_hazard(test[cols]).values.ravel()
    c_index = float(concordance_index(test.duration, -risk, test.event))
    surv = cph.predict_survival_function(test[cols], times=[horizon]).values.ravel()
    known = (test.duration >= horizon) | (test.event == 1)
    alive = (test.duration >= horizon).astype(float)
    brier = float(np.mean((alive[known] - surv[known.values]) ** 2)) if known.any() else None
    km_tr = km_fit(train.duration.values, train.event.values)
    s_null = float(km_eval(km_tr, horizon)[0])
    brier_null = float(np.mean((alive[known] - s_null) ** 2)) if known.any() else None
    # calibration: does the *level* transfer, or only the ranking?
    km_te = km_fit(test.duration.values, test.event.values)
    s_obs = float(km_eval(km_te, horizon)[0]) if test.duration.max() >= horizon else None
    quint = []
    if known.sum() >= 50:
        k = known.values
        bins = pd.qcut(pd.Series(risk[k]).rank(method="first"), 5, labels=False)
        for qi in range(5):
            m = (bins == qi).values
            quint.append({"quintile": qi + 1, "n": int(m.sum()),
                          "observed": round(float(alive[known].values[m].mean()), 4),
                          "predicted": round(float(surv[k][m].mean()), 4)})
    return {
        "train_cutoff": cutoff.isoformat(),
        "test_window": f"{test_start.isoformat()}..{test_end.isoformat()}",
        "n_train": int(len(train)),
        "n_test": int(len(test)),
        "c_index": round(c_index, 4),
        "brier_3y": round(brier, 4) if brier is not None else None,
        "brier_3y_null": round(brier_null, 4) if brier_null is not None else None,
        "horizon": horizon,
        "s_train": round(s_null, 4),
        "s_test_observed": round(s_obs, 4) if s_obs is not None else None,
        "s_test_predicted_mean": round(float(surv.mean()), 4),
        "risk_quintiles": quint,  # 1 = lowest predicted risk; observed share alive at the horizon
    }
