"""Write the README headline block from web/public/data/summary.json (between the HEADLINE markers)."""

from __future__ import annotations

import json
import re
from pathlib import Path

from .config import REPO_ROOT, WEB_DATA

START, END = "<!-- HEADLINE:START -->", "<!-- HEADLINE:END -->"


def _pct(x: float | None) -> str:
    return "n/a" if x is None else f"{100 * x:.1f}%"


def describe_key(key: str) -> str:
    """`scope|death|m{0,1}|s{0,1}` in words, as the site's methodology bar shows it."""
    parts = key.split("|")
    if len(parts) != 4:
        return key
    scope = {"all": "all listings", "top100": "Top-100 entrants", "top500": "Top-500 entrants"}.get(parts[0], parts[0])
    death = {"hard": "hard deaths (delisted)", "rank": "rank deaths", "economic": "economic deaths"}.get(parts[1], parts[1])
    mig = "migrations censored" if parts[2] == "m1" else "migrations counted as deaths"
    stables = "stablecoins excluded" if parts[3] == "s1" else "stablecoins included"
    return f"{scope}, {death}, {mig}, {stables}"


def render(summary: dict, cohorts: dict | None = None) -> str:
    key = summary["headline_key"]
    v = summary["variants"][key]
    w = v["weibull"]
    u = summary.get("universe", {})
    find = {f["id"]: f for f in summary.get("findings", [])}
    lo, hi = v["median_ci"]
    med = f"**{v['median_years']:.1f} years**" if v["median_years"] is not None else "not reached"
    ci = f" (95% CI {lo:.2f}–{hi:.2f})" if lo is not None and hi is not None else ""
    if key.startswith("all"):
        scope = "coins CMC has listed that ever traded" + (", stablecoins and wrapped assets excluded" if key.endswith("s1") else "")
    else:
        scope = "Top-100 entrants"
    mig = (v.get("dropped") or {}).get("migrations_censored")
    mig_txt = f" ({mig:,} verified migrations counted as censored, not dead)" if mig else ""
    rows = [
        (f"Median life ({scope})", f"{med}{ci}: Kaplan–Meier over {v['n']:,} coins, {v['deaths']:,} deaths{mig_txt}"),
        ("Still alive after 1 / 3 / 5 years", f"**{_pct(v['s1'])}** / **{_pct(v['s3'])}** / **{_pct(v['s5'])}**"),
        ("Lindy test", f"**k = {w['k']:.2f}** (95% CI {w['k_ci'][0]:.2f}–{w['k_ci'][1]:.2f}), verdict *{w['verdict']}*. "
                       f"A new listing dies within a year with probability {_pct(v['q_a'].get('0'))}; a five-year-old with {_pct(v['q_a'].get('5'))} (Kaplan–Meier)"),
    ]
    vd = find.get("vintage", {}).get("data")
    if vd:
        b, wv = vd["best"], vd["worst"]
        rows.append(("Vintage", f"{vd['horizon']}-year survival **{_pct(b['s'])}** for coins listed in {b['year']}, "
                                f"**{_pct(wv['s'])}** for {wv['year']} (best and worst listing years)"))
    if "zombies" in find:
        rows.append(("Formally alive, economically dead", f"**{find['zombies']['value']}** active coins trade on at most one market pair with < $1,000 a day"))
    if "cox_validation" in find:
        cv = find["cox_validation"]
        level = ("the absolute level does not" if "level does not transfer" in cv["detail"]
                 else "and the model beats the plain life table on the 3-year Brier score")
        rows.append(("Out-of-sample check", f"{cv['value']}. The ranking of risk transfers to later listings; {level} (see [methodology §5](docs/methodology.md))"))
    head = (f"**What the archive says** ({summary['mode']} tier, {u.get('total', 0):,} registry ids, "
            f"frozen {summary['freeze_date']}, variant `{key}`: {describe_key(key)}):")
    table = "\n".join(["| | |", "|---|---|"] + [f"| {a} | {b} |" for a, b in rows])
    return f"{head}\n\n{table}"


def update_readme(readme: Path = REPO_ROOT / "README.md", data_dir: Path = WEB_DATA) -> bool:
    summary = json.loads((data_dir / "summary.json").read_text(encoding="utf-8"))
    text = readme.read_text(encoding="utf-8")
    if START not in text or END not in text:
        return False
    block = f"{START}\n{render(summary)}\n{END}"
    new = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _: block, text, flags=re.S)
    readme.write_text(new, encoding="utf-8")
    return new != text
