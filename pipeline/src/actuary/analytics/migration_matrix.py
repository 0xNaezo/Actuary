"""S&P-style rank migration matrices and a test of Markov memory.

States: Top 1-10, 11-50, 51-100, 101-250, 251-1000, >1000, Dead (absorbing).
P1 is estimated from all (t, t+12 months) pairs of monthly extended snapshots, P3_emp from
(t, t+36 months) pairs; the Markov prediction is P1^3. A positive diagonal gap means leaders are
"stickier" than a memoryless chain predicts.
"""

from __future__ import annotations

from datetime import date
from typing import Iterable

import numpy as np
import pandas as pd

from .kaplan_meier import wilson

STATES = ["Top 1–10", "11–50", "51–100", "101–250", "251–1000", ">1000", "Dead"]
DEAD = 6
BOUNDS = [10, 50, 100, 250, 1000]


def rank_state(rank: float | None, dead: bool = False) -> int:
    if dead:
        return DEAD
    if rank is None or not np.isfinite(rank):
        return 5
    for i, b in enumerate(BOUNDS):
        if rank <= b:
            return i
    return 5


def counts_from_pairs(pairs: Iterable[tuple[int, int]], k: int = 7) -> np.ndarray:
    C = np.zeros((k, k), dtype=float)
    for a, b in pairs:
        C[a, b] += 1
    return C


def matrix_from_counts(C: np.ndarray) -> np.ndarray:
    P = np.zeros_like(C, dtype=float)
    for i in range(C.shape[0]):
        tot = C[i].sum()
        if tot > 0:
            P[i] = C[i] / tot
    P[DEAD] = 0.0
    P[DEAD, DEAD] = 1.0
    # rows without observations stay as identity (no information => stay)
    for i in range(C.shape[0]):
        if P[i].sum() == 0:
            P[i, i] = 1.0
    return P


def wilson_bands(C: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    lo = np.zeros_like(C, dtype=float)
    hi = np.zeros_like(C, dtype=float)
    for i in range(C.shape[0]):
        n = C[i].sum()
        for j in range(C.shape[1]):
            if i == DEAD:
                lo[i, j] = hi[i, j] = 1.0 if j == DEAD else 0.0
            elif n > 0:
                lo[i, j], hi[i, j] = wilson(C[i, j], n)
            else:
                lo[i, j], hi[i, j] = 0.0, 1.0
    return lo, hi


def memory_test(P1: np.ndarray, P3_emp: np.ndarray) -> dict:
    P3_markov = np.linalg.matrix_power(P1, 3)
    gap = P3_emp - P3_markov
    live = slice(0, DEAD)
    return {
        "p3_markov": P3_markov,
        "memory_gap": gap,
        "frobenius": float(np.linalg.norm(gap[live, :], "fro")),
        "diag_gap": np.diag(gap).tolist(),
    }


def add_months(d: date, months: int) -> date:
    y, m = divmod(d.month - 1 + months, 12)
    return date(d.year + y, m + 1, 1)


def transition_pairs(panel: pd.DataFrame, death_dates: dict[int, date], horizon_months: int) -> list[tuple[int, int]]:
    """panel: monthly snapshots with columns snapshot_date (date, 1st of month), cmc_id, cmc_rank.
    A coin observed at t moves to its bucket at t+h; absent at t+h => Dead if it died (hard)
    by then, otherwise '>1000' (alive but outside the fetched depth)."""
    by_date = {d: dict(zip(g.cmc_id.astype(int), g.cmc_rank.astype(float))) for d, g in panel.groupby("snapshot_date")}
    dates = sorted(by_date)
    date_set = set(dates)
    out: list[tuple[int, int]] = []
    for d in dates:
        d2 = add_months(d, horizon_months)
        if d2 not in date_set:
            continue
        now, later = by_date[d], by_date[d2]
        for cid, r in now.items():
            dd = death_dates.get(cid)
            if dd is not None and dd <= d:
                continue  # already dead at t (stale row)
            s0 = rank_state(r)
            if cid in later:
                s1 = rank_state(later[cid])
            else:
                s1 = DEAD if (dd is not None and dd <= d2) else 5
            out.append((s0, s1))
    return out


def comeback_rate(weekly: pd.DataFrame, league: int = 100, exit_weeks: int = 52, return_weeks: int = 4) -> tuple[float, int, int]:
    """Share of coins that sustainably left the league (>= exit_weeks consecutive weeks out after
    having been in it) and later returned for >= return_weeks consecutive weeks.
    weekly: columns snapshot_date, cmc_id, cmc_rank (weekly Top-1000)."""
    dates = sorted(weekly.snapshot_date.unique())
    pos = {d: i for i, d in enumerate(dates)}
    inl = weekly[weekly.cmc_rank <= league]
    member = inl.groupby("cmc_id").snapshot_date.apply(lambda s: sorted(pos[d] for d in s))
    exits, returns = 0, 0
    for _, idxs in member.items():
        idxs = np.asarray(idxs)
        if len(idxs) == 0:
            continue
        gaps = np.diff(idxs)
        sustained = np.nonzero(gaps > exit_weeks)[0]
        tail_out = len(dates) - 1 - idxs[-1]
        if len(sustained) == 0 and tail_out <= exit_weeks:
            continue
        exits += 1
        if len(sustained):
            # returned after a sustained exit: check the run after the first sustained gap
            after = idxs[sustained[0] + 1 :]
            run = 1
            best = 1
            for a, b in zip(after[:-1], after[1:]):
                run = run + 1 if b == a + 1 else 1
                best = max(best, run)
            if best >= return_weeks:
                returns += 1
    rate = returns / exits if exits else float("nan")
    return rate, returns, exits


def build(monthly: pd.DataFrame, weekly: pd.DataFrame, death_dates: dict[int, date]) -> dict:
    p1_pairs = transition_pairs(monthly, death_dates, 12)
    p3_pairs = transition_pairs(monthly, death_dates, 36)
    C1, C3 = counts_from_pairs(p1_pairs), counts_from_pairs(p3_pairs)
    P1, P3 = matrix_from_counts(C1), matrix_from_counts(C3)
    lo, hi = wilson_bands(C1)
    mem = memory_test(P1, P3)
    rate, k, n = comeback_rate(weekly)
    ci = wilson(k, n) if n else (0.0, 1.0)
    r = lambda M: np.round(np.asarray(M, dtype=float), 5).tolist()  # noqa: E731
    return {
        "states": STATES,
        "p1": r(P1), "p1_lo": r(lo), "p1_hi": r(hi), "n1": C1.astype(int).tolist(),
        "p3_emp": r(P3), "p3_markov": r(mem["p3_markov"]), "memory_gap": r(mem["memory_gap"]),
        "frobenius": round(mem["frobenius"], 5), "diag_gap": [round(x, 5) for x in mem["diag_gap"]],
        "comeback_rate": round(rate, 5) if np.isfinite(rate) else None, "comeback_n": n, "comeback_ci": [round(ci[0], 5), round(ci[1], 5)],
        "pairs_1y": len(p1_pairs), "pairs_3y": len(p3_pairs),
    }
