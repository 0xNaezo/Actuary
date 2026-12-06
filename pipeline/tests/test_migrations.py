"""Reincarnation filter: notice classifier, heuristics, curated registry."""

from datetime import date

import pandas as pd
import pytest

from actuary.transform import detect_migrations as dm


@pytest.mark.parametrize(
    "text,label",
    [
        (None, "none"),
        ("", "none"),
        ("The project has migrated to a new contract. Swap at 1:1.", "migration"),
        ("MATIC has been rebranded to POL.", "migration"),
        ("The protocol was exploited and the team has shut down.", "exploit_collapse"),
        ("After the hack the team migrated to a new contract.", "exploit_collapse"),
        ("Rug pull reported by the community.", "exploit_collapse"),
        ("Trading is limited on <a href='x'>some exchanges</a>.", "other"),
    ],
)
def test_classify_notice(text, label):
    assert dm.classify_notice(text) == label


def _frame():
    return pd.DataFrame({
        "cmc_id": [10, 11, 12, 13],
        "name": ["Alpha Token", "Alpha", "Gamma", "Delta"],
        "slug": ["alpha-old", "alpha", "gamma", "delta"],
        "is_active": [False, True, False, True],
        "death_date": [date(2022, 3, 1), None, date(2022, 3, 1), None],
        "birth_date": [date(2019, 1, 1), date(2022, 3, 20), date(2019, 1, 1), date(2018, 1, 1)],
        "website_domain": [None, None, "gamma.io", "gamma.io"],
        "twitter_username": [None] * 4,
        "source_code": [None] * 4,
        "notice": ["Alpha migrated to a new contract", None, "Gamma rebranded to Delta", None],
    })


def test_heuristic_candidates():
    cand = dm.heuristic_candidates(_frame())
    pairs = {(r.from_id, r.to_id): r.evidence for r in cand.itertuples()}
    assert pairs[(10, 11)] == "name+date"
    assert pairs[(12, 13)] == "website_domain"


def test_apply_migrations_auto_and_curated():
    curated = {
        "migrations": [{"from_id": 12, "to_id": 13, "classification": "benign_migration"}],
        "known_collapses": [{"id": 10}],
    }
    c = dm.apply_migrations(_frame(), curated).set_index("cmc_id")
    assert bool(c.loc[12, "migration_verified"]) and c.loc[12, "migration_evidence"] == "curated"
    assert c.loc[10, "notice_class"] == "exploit_collapse"
    assert bool(c.loc[10, "migration_auto"])  # auto flag from notice + heuristic, curated collapse overrides class only


def test_curated_registry_is_well_formed():
    reg = dm.load_curated()
    ids = [m["from_id"] for m in reg["migrations"]]
    assert len(ids) == len(set(ids))
    for m in reg["migrations"]:
        assert m["from_id"] != m["to_id"] and m["classification"] in {"benign_migration", "collapse_relaunch"}
