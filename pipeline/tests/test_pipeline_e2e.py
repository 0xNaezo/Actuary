"""End-to-end on a SYNTHETIC raw cache (numbers are meaningless; this only exercises the code
paths): raw gzip cache -> warehouse -> every web bundle -> the same checks `make verify` runs."""

import json
import shutil

import pytest

from actuary import verify
from actuary.analytics.export_web import export
from actuary.transform.build_warehouse import build, read_coins

from synth import make_raw_cache


@pytest.fixture(scope="module")
def full(tmp_path_factory):
    root = tmp_path_factory.mktemp("raw")
    truth = make_raw_cache(root)
    wh, data = root / "wh", root / "data"
    meta = build(root=root, out=wh)
    res = export(n_boot=20, out=data, warehouse=wh, root=root)
    return {"root": root, "truth": truth, "wh": wh, "data": data, "meta": meta, "res": res}


def test_warehouse_built(full):
    assert full["meta"]["tier_snapshots"] is True
    coins = read_coins(full["wh"])
    assert len(coins) == 140
    dead_truth = {c["id"] for c in full["truth"]["coins"] if c["death_w"] is not None}
    dead = set(coins[~coins.is_active].cmc_id)
    assert dead == dead_truth
    assert coins.loc[coins.cmc_id == 1001, "is_stable_or_wrapped"].item()
    assert coins.death_date.notna().sum() == len(dead_truth)


def test_snapshot_bundles_present(full):
    assert full["res"]["mode"] == "startup"
    for name in ("migration_matrix.json", "survivorship_backtest.json", "bump_top20.json", "cox_snapshots.json"):
        assert (full["data"] / name).exists(), name
    summary = json.loads((full["data"] / "summary.json").read_text())
    assert summary["headline_key"] == "top100|hard|m1|s1"
    assert summary["tiers"] == {"universe": True, "snapshots": True}


def test_bundles_pass_verify(full):
    problems = verify.check_bundles(full["data"])
    assert problems == [], problems


def test_matrix_rows_stochastic(full):
    mm = json.loads((full["data"] / "migration_matrix.json").read_text())
    for row in mm["p1"]:
        assert sum(row) == pytest.approx(1, abs=1e-3)


def test_universe_only_tier(tmp_path):
    make_raw_cache(tmp_path)
    shutil.rmtree(tmp_path / "keyed" / "v1__cryptocurrency__listings__historical")
    shutil.rmtree(tmp_path / "keyed" / "v1__global-metrics__quotes__historical")
    wh, data = tmp_path / "wh", tmp_path / "data"
    data.mkdir()
    (data / "bump_top20.json").write_text("{}")  # stale snapshots bundle must be removed
    meta = build(root=tmp_path, out=wh)
    assert meta["tier_snapshots"] is False
    res = export(n_boot=10, out=data, warehouse=wh, root=tmp_path)
    assert res["mode"] == "keyless" and res["headline"] == "all|hard|m1|s1"
    assert not (data / "bump_top20.json").exists()
    assert verify.check_bundles(data) == []
    twins = json.loads((data / "knn_dead_twins.json").read_text())
    assert twins["tier"] == "universe" and len(twins["points"]) > 0


def test_median_ci_brackets_the_median(full):
    summ = json.loads((full["data"] / "summary.json").read_text())
    for k, v in summ["variants"].items():
        med, (lo, hi) = v["median_years"], v["median_ci"]
        if med is None:
            continue
        assert lo is None or lo <= med + 1e-9, k
        assert hi is None or hi >= med - 1e-9, k


def test_verify_flags_a_reversed_median_ci(full, tmp_path):
    data = tmp_path / "data"
    shutil.copytree(full["data"], data)
    p = data / "summary.json"
    summ = json.loads(p.read_text())
    v = summ["variants"][summ["headline_key"]]
    v["median_years"], v["median_ci"] = 1.0, [1.2, 0.8]
    p.write_text(json.dumps(summ))
    assert any("median CI" in x for x in verify.check_bundles(data))


def test_readme_headline_block(full, tmp_path):
    from actuary.headline import END, START, update_readme
    readme = tmp_path / "README.md"
    readme.write_text(f"# x\n\n{START}\n{END}\n\nrest\n")
    assert update_readme(readme, full["data"]) is True
    text = readme.read_text()
    assert "Median life" in text and "Lindy test" in text and text.endswith("rest\n")
    assert update_readme(readme, full["data"]) is False  # idempotent
