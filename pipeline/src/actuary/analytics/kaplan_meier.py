"""Kaplan-Meier estimator with Greenwood variance and log-log confidence bands,
median survival (band inversion), RMST, conditional survival and actuarial life tables.
Pure numpy; cross-checked against lifelines in the test-suite."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy import stats

Z95 = float(stats.norm.ppf(0.975))


@dataclass
class KMResult:
    t: np.ndarray  # distinct times, starting with 0
    s: np.ndarray  # S(t) right-continuous value at t
    lo: np.ndarray
    hi: np.ndarray
    at_risk: np.ndarray  # n_j just before t_j
    deaths: np.ndarray  # d_j at t_j
    greenwood: np.ndarray  # cumulative sum d/(n(n-d))
    n: int
    events: int
    t_max: float  # last observed time (event or censoring)
    sorted_durations: np.ndarray | None = None

    def at_risk_at(self, x) -> np.ndarray:
        x = np.atleast_1d(np.asarray(x, dtype=float))
        assert self.sorted_durations is not None
        return self.n - np.searchsorted(self.sorted_durations, x, side="left")

    def __call__(self, x) -> np.ndarray:
        return km_eval(self, x)


def km_fit(durations, events, alpha: float = 0.05) -> KMResult:
    T = np.asarray(durations, dtype=float)
    E = np.asarray(events, dtype=int)
    if T.ndim != 1 or T.shape != E.shape:
        raise ValueError("durations and events must be 1-D of equal length")
    if len(T) == 0:
        raise ValueError("empty sample")
    if np.any(T < 0) or not np.all(np.isfinite(T)):
        raise ValueError("durations must be finite and non-negative")
    z = float(stats.norm.ppf(1 - alpha / 2))
    order = np.argsort(T, kind="mergesort")
    T, E = T[order], E[order]
    times, idx = np.unique(T, return_index=True)
    # number at risk just before each distinct time: all with T >= t
    n_at = len(T) - idx
    d_at = np.add.reduceat(E, idx)
    mask = d_at > 0
    et, en, ed = times[mask], n_at[mask], d_at[mask]
    factors = 1.0 - ed / en
    s = np.cumprod(factors)
    with np.errstate(divide="ignore", invalid="ignore"):
        incr = np.where(en > ed, ed / (en * (en - ed)), np.inf)
    gw = np.cumsum(incr)
    with np.errstate(divide="ignore", invalid="ignore"):
        log_s = np.log(s)
        se_theta = np.sqrt(gw) / np.abs(log_s)
        lo = np.power(s, np.exp(z * se_theta))
        hi = np.power(s, np.exp(-z * se_theta))
    # degenerate points: S==1 (no info) or S==0
    lo = np.where(s >= 1.0, 1.0, np.where(s <= 0, 0.0, lo))
    hi = np.where(s >= 1.0, 1.0, np.where(s <= 0, 0.0, hi))
    lo = np.nan_to_num(lo, nan=0.0)
    hi = np.nan_to_num(hi, nan=1.0)
    t0 = np.concatenate([[0.0], et])
    return KMResult(
        t=t0,
        s=np.concatenate([[1.0], s]),
        lo=np.concatenate([[1.0], lo]),
        hi=np.concatenate([[1.0], hi]),
        at_risk=np.concatenate([[len(T)], en]),
        deaths=np.concatenate([[0], ed]),
        greenwood=np.concatenate([[0.0], gw]),
        n=int(len(T)),
        events=int(E.sum()),
        t_max=float(T.max()),
        sorted_durations=T,
    )


def _step(res: KMResult, arr: np.ndarray, x) -> np.ndarray:
    x = np.atleast_1d(np.asarray(x, dtype=float))
    i = np.searchsorted(res.t, x, side="right") - 1
    i = np.clip(i, 0, len(res.t) - 1)
    return arr[i]


def km_eval(res: KMResult, x) -> np.ndarray:
    return _step(res, res.s, x)


def km_band(res: KMResult, x) -> tuple[np.ndarray, np.ndarray]:
    return _step(res, res.lo, x), _step(res, res.hi, x)


def km_median(res: KMResult, q: float = 0.5) -> tuple[float | None, float | None, float | None]:
    """Median survival and a CI from inverting the log-log pointwise band
    (Brookmeyer-Crowley-type interval). None where not reached."""

    def first_below(arr: np.ndarray) -> float | None:
        hit = np.nonzero(arr <= q + 1e-12)[0]
        return float(res.t[hit[0]]) if len(hit) else None

    # the lower band crosses q first (lower CI limit), the upper band last (upper CI limit)
    return first_below(res.s), first_below(res.lo), first_below(res.hi)


def rmst(res: KMResult, tau: float) -> tuple[float, float]:
    """Restricted mean survival time on [0, tau] and its standard error."""
    tau = float(tau)
    t = np.concatenate([res.t[res.t < tau], [tau]])
    s = km_eval(res, t[:-1])
    widths = np.diff(t)
    area = float(np.sum(s * widths))
    # SE: sum over event times <= tau of A_j^2 d_j / (n_j (n_j - d_j)), A_j = int_{t_j}^{tau} S
    ev = (res.deaths > 0) & (res.t <= tau)
    var = 0.0
    if ev.any():
        seg = s * widths  # area of each step segment
        tail = np.cumsum(seg[::-1])[::-1]  # area from each knot to tau
        knot_idx = np.nonzero(ev[: len(t) - 1])[0]
        for j in knot_idx:
            n_j, d_j = res.at_risk[j], res.deaths[j]
            if n_j > d_j:
                var += tail[j] ** 2 * d_j / (n_j * (n_j - d_j))
    return area, float(np.sqrt(var))


def conditional_survival(res: KMResult, a: float, delta: float) -> float | None:
    sa = float(km_eval(res, a)[0])
    if sa <= 0 or a > res.t_max:
        return None
    if a + delta > res.t_max:
        return None
    return float(km_eval(res, a + delta)[0]) / sa


def remaining_life(res: KMResult, a: float, horizon: float = 10.0) -> float | None:
    """e(a): expected remaining life (restricted to `horizon` years and to follow-up)."""
    sa = float(km_eval(res, a)[0])
    if sa <= 0 or a >= res.t_max:
        return None
    upper = min(a + horizon, res.t_max)
    grid_t = np.concatenate([[a], res.t[(res.t > a) & (res.t < upper)], [upper]])
    s = km_eval(res, grid_t[:-1])
    return float(np.sum(s * np.diff(grid_t)) / sa)


def life_table(durations, events, max_age: int = 10) -> list[dict]:
    """Actuarial life table by integer age with Wilson 95% CI on q(a)."""
    T = np.asarray(durations, dtype=float)
    E = np.asarray(events, dtype=int)
    rows = []
    for a in range(max_age + 1):
        entering = T >= a
        n = int(entering.sum())
        if n == 0:
            break
        in_band = entering & (T < a + 1)
        d = int((in_band & (E == 1)).sum())
        c = int((in_band & (E == 0)).sum())
        n_eff = n - c / 2.0
        q = d / n_eff if n_eff > 0 else float("nan")
        lo, hi = wilson(d, n_eff)
        rows.append({"age": a, "at_risk": n, "deaths": d, "censored": c, "q": q, "q_lo": lo, "q_hi": hi})
    return rows


def wilson(k: float, n: float, z: float = Z95) -> tuple[float, float]:
    if n <= 0:
        return 0.0, 1.0
    p = k / n
    den = 1 + z * z / n
    center = (p + z * z / (2 * n)) / den
    half = z * np.sqrt(max(p * (1 - p) / n + z * z / (4 * n * n), 0.0)) / den
    return float(max(0.0, center - half)), float(min(1.0, center + half))


def curve_on_grid(res: KMResult, step: float = 0.05, t_end: float | None = None) -> dict[str, list[float]]:
    """Downsample to a fixed grid (keeps the JSON bundle small); stops at follow-up."""
    t_end = min(t_end if t_end is not None else res.t_max, res.t_max)
    grid = np.round(np.arange(0.0, t_end + 1e-9, step), 6)
    lo, hi = km_band(res, grid)
    n_at = res.at_risk_at(grid)
    return {
        "t": grid.tolist(),
        "s": np.round(km_eval(res, grid), 5).tolist(),
        "lo": np.round(lo, 5).tolist(),
        "hi": np.round(hi, 5).tolist(),
        "at_risk": n_at.astype(int).tolist(),
    }
