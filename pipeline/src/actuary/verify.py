"""`make verify`: receipts integrity + bundle invariants (+ the offline test-suite via Makefile)."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from .config import PROOF_DIR, REPO_ROOT, WEB_DATA, load_api_settings
from .receipts import scan_for_secrets, verify_manifest

REQUIRED = ["summary.json", "survival_curves.json", "lindy_weibull.json", "cox_model.json", "cohort_heatmap.json",
            "pre_delisting.json", "graveyard_index.json", "knn_dead_twins.json", "coin_directory.json", "coin_features.json",
            "provenance_manifest.json"]


def _no_nan(obj, path="$") -> list[str]:
    bad = []
    if isinstance(obj, float) and not math.isfinite(obj):
        bad.append(path)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            bad += _no_nan(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, v in enumerate(obj[:5000]):
            bad += _no_nan(v, f"{path}[{i}]")
    return bad


def check_bundles(data_dir: Path = WEB_DATA) -> list[str]:
    problems = []
    for name in REQUIRED:
        p = data_dir / name
        if not p.exists():
            problems.append(f"missing bundle {name}")
            continue
        try:
            obj = json.loads(p.read_text(encoding="utf-8"), parse_constant=lambda c: float("nan"))
        except json.JSONDecodeError as exc:
            problems.append(f"{name}: invalid JSON {exc}")
            continue
        problems += [f"{name}: non-finite at {x}" for x in _no_nan(obj)[:5]]
    sc = data_dir / "survival_curves.json"
    if sc.exists():
        curves = json.loads(sc.read_text())
        for k, v in curves["variants"].items():
            s = v["km"]["s"]
            if any(b > a + 1e-12 for a, b in zip(s, s[1:])):
                problems.append(f"survival curve {k} not monotone")
            if any(not (lo - 1e-9 <= x <= hi + 1e-9) for x, lo, hi in zip(s, v["km"]["lo"], v["km"]["hi"])):
                problems.append(f"survival curve {k} outside its CI band")
    sm = data_dir / "summary.json"
    if sm.exists():
        summ = json.loads(sm.read_text())
        if summ["headline_key"] not in summ["variants"]:
            problems.append("summary.headline_key missing from variants")
        for k, v in summ["variants"].items():
            if v["n"] != v["deaths"] + v["censored"]:
                problems.append(f"summary {k}: n != deaths + censored")
            med, (lo, hi) = v.get("median_years"), v.get("median_ci", [None, None])
            if med is not None and lo is not None and lo > med + 1e-9:
                problems.append(f"summary {k}: median CI lower limit above the median")
            if med is not None and hi is not None and hi < med - 1e-9:
                problems.append(f"summary {k}: median CI upper limit below the median")
    return problems


def main() -> int:
    ok, issues = verify_manifest(PROOF_DIR)
    print(f"[receipts] manifest {'OK' if ok else 'FAILED'} ({PROOF_DIR})")
    for i in issues:
        print("   -", i)
    key = load_api_settings().api_key
    leaks = scan_for_secrets([REPO_ROOT], key)
    print(f"[secrets] {'clean' if not leaks else 'LEAK: ' + ', '.join(leaks)} (every file git would commit)")
    probs = check_bundles()
    print(f"[bundles] {'OK' if not probs else 'FAILED'} ({WEB_DATA})")
    for p in probs:
        print("   -", p)
    return 0 if ok and not leaks and not probs else 1


if __name__ == "__main__":
    sys.exit(main())
