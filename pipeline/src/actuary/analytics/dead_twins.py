"""'Dead twins': the closest historical dead coins to a given coin.

Universe tier (keyless data): birth-profile vectors of every dead coin (a = 0, rem = lifetime);
the client keeps candidates that outlived the query coin's age and ranks them by weighted
euclidean distance on robust-standardised features.
Snapshots tier: dynamic profiles of dead coins observed at half-year ages
(log rank, log mcap, log turnover, log pairs, token flag, birth cycle ratio); the client keeps
observations within +-20% (min +-0.25y) of the query age.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

UNIVERSE_FEATURES = [
    ("birth_year", "Birth year", 1.0),
    ("is_token", "Token vs coin", 1.5),
    ("infinite_supply", "Infinite supply", 0.5),
    ("is_mineable", "Mineable", 1.0),
    ("boom_index", "Listing-boom index at birth", 1.0),
    ("platform_Ethereum", "Ethereum", 0.75),
    ("platform_BNB", "BNB Chain", 0.75),
    ("platform_Solana", "Solana", 0.75),
    ("platform_Base", "Base", 0.75),
    ("platform_Other", "Other chain", 0.75),
]

SNAPSHOT_FEATURES = [
    ("log_rank", "log rank", 2.0),
    ("log_mcap", "log(1+mcap)", 1.0),
    ("log_turnover", "log(vol/mcap)", 1.5),
    ("log_pairs", "log(1+pairs)", 2.0),
    ("is_token", "Token vs coin", 0.75),
    ("birth_c", "Cycle ratio at birth", 0.75),
]


def robust_scaler(X: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    center = np.nanmedian(X, axis=0)
    q75, q25 = np.nanpercentile(X, [75, 25], axis=0)
    scale = q75 - q25
    std = np.nanstd(X, axis=0)
    scale = np.where(scale > 1e-9, scale, np.where(std > 1e-9, std, 1.0))
    return center, scale


def build_index(points: pd.DataFrame, features: list[tuple[str, str, float]], tier: str) -> dict:
    cols = [f for f, _, _ in features]
    X = points[cols].astype(float).values
    center, scale = robust_scaler(X)
    Z = np.round(np.nan_to_num((X - center) / scale, nan=0.0), 3)
    pts = []
    for (_, r), z in zip(points.iterrows(), Z):
        pts.append({"id": int(r.cmc_id), "n": str(r["name"]), "s": str(r.symbol), "a": round(float(r.a), 3), "rem": round(float(r.rem), 3), "d": str(r.death_date), "x": z.tolist()})
    return {
        "tier": tier,
        "features": cols,
        "labels": [lbl for _, lbl, _ in features],
        "weights": [w for _, _, w in features],
        "center": np.round(center, 6).tolist(),
        "scale": np.round(scale, 6).tolist(),
        "points": pts,
    }


def query(index: dict, x: np.ndarray, age: float, k: int = 3) -> list[dict]:
    """Reference implementation of the browser lookup (web/src/lib/scoring.ts), used in tests."""
    w = np.asarray(index["weights"], dtype=float)
    z = (np.asarray(x, dtype=float) - np.asarray(index["center"])) / np.asarray(index["scale"])
    cands = []
    for p in index["points"]:
        if index["tier"] == "universe":
            if p["rem"] <= age:
                continue
        else:
            tol = max(0.2 * age, 0.25)
            if abs(p["a"] - age) > tol:
                continue
        d = float(np.sqrt(np.sum(w * (np.asarray(p["x"]) - z) ** 2)))
        cands.append((d, p))
    cands.sort(key=lambda t: t[0])
    seen, out = set(), []
    for d, p in cands:
        if p["id"] in seen:
            continue
        seen.add(p["id"])
        out.append({**p, "distance": d})
        if len(out) == k:
            break
    return out
