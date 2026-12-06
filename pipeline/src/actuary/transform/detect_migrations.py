"""Reincarnation filter: separate ticker migrations / rebrands from real deaths.

1. Regex classifier over the free-text `notice` of /v2/cryptocurrency/info.
2. Heuristic matcher (dead A, active B): same website domain / twitter handle / source repo, or a
   similar name with B listed within 45 days of A's last data point.
3. Curated, hand-verified registry (pipeline/curated/migrations.json) has the final word.
"""

from __future__ import annotations

import json
import re
from difflib import SequenceMatcher
from pathlib import Path

import pandas as pd

from ..config import CURATED

MIGRATION_RE = re.compile(
    r"\b(migrat\w*|token swap|swap(ped)? to|rebrand\w*|renamed|contract swap|upgraded to|merged into|merge[sd]? with|redenominat\w*|new contract|v2 token|token upgrade|converted to)\b",
    re.I,
)
COLLAPSE_RE = re.compile(
    r"\b(exploit\w*|hack\w*|bankrupt\w*|insolven\w*|delist\w*|scam\w*|rug ?pull\w*|rugged|discontinu\w*|shut(ting)? down|ceased|abandon\w*|ponzi|fraud\w*|depeg\w*|collapse\w*)\b",
    re.I,
)


def classify_notice(text: str | None) -> str:
    if not text:
        return "none"
    t = re.sub(r"<[^>]+>", " ", str(text))
    mig = bool(MIGRATION_RE.search(t))
    col = bool(COLLAPSE_RE.search(t))
    if col and not mig:
        return "exploit_collapse"
    if mig and not col:
        return "migration"
    if mig and col:
        # e.g. "after the exploit the team migrated to a new contract": a relaunch, not benign
        return "exploit_collapse"
    return "other"


def load_curated(path: Path = CURATED / "migrations.json") -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def _norm_name(s: str | None) -> str:
    s = (s or "").lower()
    s = re.sub(r"\(.*?\)|\b(old|new|v1|v2|token|coin|network|protocol)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", "", s)


def heuristic_candidates(coins: pd.DataFrame, window_days: int = 45) -> pd.DataFrame:
    """coins: cmc_id, name, slug, is_active, death_date, birth_date, website_domain, twitter_username, source_code."""
    dead = coins[~coins.is_active & coins.death_date.notna()]
    alive = coins[coins.is_active]
    out = []
    for key in ("website_domain", "twitter_username", "source_code"):
        if key not in coins:
            continue
        a = alive.dropna(subset=[key])
        a = a[a[key].astype(str).str.len() > 3]
        idx = a.groupby(key).cmc_id.apply(list).to_dict()
        for _, r in dead.dropna(subset=[key]).iterrows():
            for b in idx.get(r[key], [])[:3]:
                if b != r.cmc_id:
                    out.append({"from_id": int(r.cmc_id), "to_id": int(b), "evidence": key})
    # similar name + listed close to the old coin's last data point
    alive_by_birth = alive.dropna(subset=["birth_date"]).sort_values("birth_date")
    births = pd.to_datetime(alive_by_birth.birth_date)
    for _, r in dead.iterrows():
        d = pd.Timestamp(r.death_date)
        lo, hi = d - pd.Timedelta(days=window_days), d + pd.Timedelta(days=window_days)
        near = alive_by_birth[(births >= lo) & (births <= hi)]
        n0 = _norm_name(r["name"])
        if not n0 or near.empty:
            continue
        for _, b in near.iterrows():
            if SequenceMatcher(None, n0, _norm_name(b["name"])).ratio() >= 0.85:
                out.append({"from_id": int(r.cmc_id), "to_id": int(b.cmc_id), "evidence": "name+date"})
    if not out:
        return pd.DataFrame(columns=["from_id", "to_id", "evidence"])
    df = pd.DataFrame(out)
    return df.groupby(["from_id", "to_id"]).evidence.apply(lambda s: ",".join(sorted(set(s)))).reset_index()


def apply_migrations(coins: pd.DataFrame, curated: dict | None = None) -> pd.DataFrame:
    """Adds notice_class, migrated_to_id, migration_verified (curated), migration_auto
    (notice says migration AND a heuristic successor exists) and cause."""
    curated = curated or load_curated()
    c = coins.copy()
    c["notice_class"] = c.notice.map(classify_notice) if "notice" in c else "none"
    cand = heuristic_candidates(c)
    best = cand.sort_values("evidence").drop_duplicates("from_id").set_index("from_id") if len(cand) else pd.DataFrame()
    c["migrated_to_id"] = c.cmc_id.map(best.to_id) if len(best) else None
    c["migration_evidence"] = c.cmc_id.map(best.evidence) if len(best) else None
    c["migration_auto"] = (c.notice_class == "migration") & c.migrated_to_id.notna()
    c["migration_verified"] = False
    for m in curated.get("migrations", []):
        if m.get("classification") != "benign_migration":
            continue
        mask = c.cmc_id == m["from_id"]
        c.loc[mask, "migration_verified"] = True
        c.loc[mask, "migrated_to_id"] = m["to_id"]
        c.loc[mask, "migration_evidence"] = "curated"
    for k in curated.get("known_collapses", []):
        c.loc[c.cmc_id == k["id"], "notice_class"] = "exploit_collapse"
    return c
