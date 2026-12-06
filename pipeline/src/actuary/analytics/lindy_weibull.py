"""The Lindy test: does a coin's risk of death fall with age?

* Weibull MLE for right-censored data via the profile likelihood in k
  (theta = lambda^k has a closed form given k), so each fit is a 1-D optimisation.
* Likelihood-ratio test of H0: k = 1 (exponential, memoryless) vs H1: k != 1.
* Stratified bootstrap (by event indicator) CI for k.
* Non-parametric check: kernel-smoothed Nelson-Aalen hazard h(t).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
from scipy import optimize, stats

from ..config import RANDOM_SEED

K_BOUNDS = (0.05, 10.0)


@dataclass
class WeibullFitResult:
    k: float
    k_ci: tuple[float, float]
    lam: float
    loglik: float
    loglik_exp: float
    lrt_stat: float
    lrt_p: float
    verdict: str
    n: int
    events: int

    def to_json(self) -> dict:
        d = asdict(self)
        d["lambda"] = d.pop("lam")
        d["k_ci"] = list(d["k_ci"])
        return d


def _prep(T, E):
    T = np.asarray(T, dtype=float)
    E = np.asarray(E, dtype=float)
    T = np.maximum(T, 1e-6)
    return T, E


def profile_loglik(k: float, T: np.ndarray, E: np.ndarray, logT: np.ndarray | None = None) -> float:
    """l_p(k) = D ln k + (k-1) sum(d ln T) - D ln(sum T^k / D) - D."""
    D = E.sum()
    if D <= 0:
        return -np.inf
    if logT is None:
        logT = np.log(T)
    # log-sum-exp for numerical stability of sum T^k
    a = k * logT
    m = a.max()
    log_sum = m + np.log(np.exp(a - m).sum())
    return float(D * np.log(k) + (k - 1) * np.dot(E, logT) - D * (log_sum - np.log(D)) - D)


def weibull_mle(T, E) -> tuple[float, float, float]:
    """Returns (k, lambda, loglik)."""
    T, E = _prep(T, E)
    logT = np.log(T)
    res = optimize.minimize_scalar(
        lambda k: -profile_loglik(k, T, E, logT), bounds=K_BOUNDS, method="bounded", options={"xatol": 1e-7}
    )
    k = float(res.x)
    D = E.sum()
    lam = float((np.sum(T**k) / D) ** (1.0 / k))
    return k, lam, -float(res.fun)


def weibull_loglik(k: float, lam: float, T, E) -> float:
    T, E = _prep(T, E)
    z = T / lam
    return float(np.sum(E * (np.log(k) - np.log(lam) + (k - 1) * np.log(z)) - z**k))


def exponential_loglik(T, E) -> tuple[float, float]:
    T, E = _prep(T, E)
    lam0 = float(T.sum() / E.sum())
    return lam0, weibull_loglik(1.0, lam0, T, E)


def bootstrap_k(T, E, n_boot: int = 1000, seed: int = RANDOM_SEED, alpha: float = 0.05) -> tuple[float, float]:
    T, E = _prep(T, E)
    rng = np.random.default_rng(seed)
    ev = np.nonzero(E == 1)[0]
    ce = np.nonzero(E == 0)[0]
    ks = np.empty(n_boot)
    logT = np.log(T)
    for b in range(n_boot):
        idx = np.concatenate([rng.choice(ev, len(ev), replace=True), rng.choice(ce, len(ce), replace=True)]) if len(ce) else rng.choice(ev, len(ev), replace=True)
        Tb, Eb, lTb = T[idx], E[idx], logT[idx]
        r = optimize.minimize_scalar(lambda k: -profile_loglik(k, Tb, Eb, lTb), bounds=K_BOUNDS, method="bounded", options={"xatol": 1e-5})
        ks[b] = r.x
    lo, hi = np.quantile(ks, [alpha / 2, 1 - alpha / 2])
    return float(lo), float(hi)


def verdict_for(k_ci: tuple[float, float], p: float, alpha: float = 0.05) -> str:
    if p < alpha and k_ci[1] < 1.0:
        return "lindy"
    if p < alpha and k_ci[0] > 1.0:
        return "aging"
    return "memoryless"


def lindy_test(T, E, n_boot: int = 1000, seed: int = RANDOM_SEED) -> WeibullFitResult:
    T, E = _prep(T, E)
    if E.sum() < 3:
        raise ValueError("need at least 3 events for a Weibull fit")
    k, lam, ll1 = weibull_mle(T, E)
    _, ll0 = exponential_loglik(T, E)
    stat = max(0.0, 2 * (ll1 - ll0))
    p = float(stats.chi2.sf(stat, 1))
    ci = bootstrap_k(T, E, n_boot=n_boot, seed=seed) if n_boot > 0 else (k, k)
    return WeibullFitResult(
        k=k, k_ci=ci, lam=lam, loglik=ll1, loglik_exp=ll0, lrt_stat=stat, lrt_p=p,
        verdict=verdict_for(ci, p), n=int(len(T)), events=int(E.sum()),
    )


def weibull_survival(t, k: float, lam: float) -> np.ndarray:
    t = np.asarray(t, dtype=float)
    return np.exp(-np.power(np.maximum(t, 0) / lam, k))


def weibull_hazard(t, k: float, lam: float) -> np.ndarray:
    t = np.maximum(np.asarray(t, dtype=float), 1e-3)
    return (k / lam) * np.power(t / lam, k - 1)


def smoothed_hazard(T, E, ages=None, bandwidth: float = 0.5) -> dict[str, list[float]]:
    """Epanechnikov-kernel smoothed Nelson-Aalen hazard with boundary renormalisation near 0.
    Returns annualised hazard and a log-scale 95% band."""
    T, E = _prep(T, E)
    if ages is None:
        ages = np.round(np.arange(0.0, 10.0 + 1e-9, 0.25), 4)
    ages = np.asarray(ages, dtype=float)
    order = np.argsort(T)
    Ts, Es = T[order], E[order]
    times, idx = np.unique(Ts, return_index=True)
    n_at = len(Ts) - idx
    d_at = np.add.reduceat(Es, idx)
    m = d_at > 0
    tj, nj, dj = times[m], n_at[m], d_at[m]
    dH = dj / nj
    varH = dj / nj**2
    h, lo, hi = [], [], []
    tmax = float(tj.max()) if len(tj) else 0.0
    for a in ages:
        u = (a - tj) / bandwidth
        K = np.where(np.abs(u) <= 1, 0.75 * (1 - u**2), 0.0) / bandwidth
        # boundary correction: event times live on [0, inf) so u <= a / bandwidth
        mass = _epan_mass(-1.0, min(1.0, a / bandwidth)) or 1.0
        est = float(np.sum(K * dH) / mass)
        var = float(np.sum(K**2 * varH) / mass**2)
        if est > 0 and a <= tmax:
            se_log = np.sqrt(var) / est
            h.append(est)
            lo.append(est * float(np.exp(-1.96 * se_log)))
            hi.append(est * float(np.exp(1.96 * se_log)))
        else:
            h.append(float("nan"))
            lo.append(float("nan"))
            hi.append(float("nan"))
    return {"age": ages.tolist(), "h": h, "lo": lo, "hi": hi}


def _epan_mass(a: float, b: float) -> float:
    """Integral of 0.75(1-u^2) over [a, b] within [-1, 1]."""
    a, b = max(-1.0, a), min(1.0, b)
    if b <= a:
        return 0.0
    F = lambda u: 0.75 * (u - u**3 / 3)  # noqa: E731
    return F(b) - F(a)
