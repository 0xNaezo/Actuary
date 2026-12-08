"""Select representative raw responses from the cache and commit them as receipts (docs/proof)."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from .config import PROOF_DIR, RAW_CACHE
from .normalize import as_list, parse_ts
from .receipts import build_manifest, write_credit_ledger, write_proof
from .transform.loaders import iter_records

log = logging.getLogger("actuary.proofs")


def _first(endpoint: str, pred=lambda rec: True, modes=("keyed", "keyless")) -> dict[str, Any] | None:
    for _, _, rec in iter_records(endpoint, modes):
        if pred(rec):
            return rec
    return None


def _param(rec, k):
    return str((rec.get("request") or {}).get("params", {}).get(k, ""))


def make_proofs(proof_dir: Path = PROOF_DIR, ledger_path: Path = RAW_CACHE / "ledger.jsonl") -> list[str]:
    # Without the raw cache there is nothing to rebuild from: refuse rather than overwrite the
    # committed receipts with an empty ledger (a clean clone has no raw_cache/).
    if not ledger_path.exists():
        raise SystemExit(
            f"{ledger_path} not found. Receipts are rebuilt from the raw cache written by `make harvest` / "
            "`make ingest`; the committed docs/proof was left untouched. `make verify` checks it as is."
        )
    written: list[str] = []

    def put(rec, name, **kw):
        if rec is not None:
            write_proof(rec, name, proof_dir=proof_dir, **kw)
            written.append(name)

    put(_first("/v1/cryptocurrency/map", lambda r: _param(r, "listing_status") == "active" and _param(r, "start") == "1"), "map_active_sample.json")
    put(_first("/v1/cryptocurrency/map", lambda r: _param(r, "listing_status") == "inactive"), "map_inactive_sample.json")
    put(_first("/v1/cryptocurrency/map", lambda r: _param(r, "listing_status") == "untracked" and _param(r, "start") == "1"), "map_untracked_sample.json")

    def dead_rows(payload):
        ts = parse_ts((payload.get("status") or {}).get("timestamp"))
        rows = [d for d in as_list(payload.get("data")) if parse_ts(d.get("last_updated")) and ts and (ts - parse_ts(d.get("last_updated"))).days > 2]
        return {**payload, "data": rows}

    put(_first("/v3/cryptocurrency/quotes/latest"), "quotes_latest_inactive_sample.json", select=dead_rows, max_rows=40)

    def with_notice(payload):
        data = payload.get("data") or {}
        rows = {k: {kk: vv for kk, vv in v.items() if kk != "description"} for k, v in data.items() if isinstance(v, dict) and v.get("notice")}
        if len(rows) < 5:
            rows = {k: {kk: vv for kk, vv in v.items() if kk != "description"} for k, v in list(data.items())[:20] if isinstance(v, dict)}
        return {**payload, "data": rows}

    best = None
    for _, _, rec in iter_records("/v2/cryptocurrency/info"):
        n = sum(1 for v in (rec["payload"].get("data") or {}).values() if isinstance(v, dict) and v.get("notice") and v.get("status") != "active")
        if best is None or n > best[0]:
            best = (n, rec)
    put(best[1] if best else None, "info_dead_coins_sample.json", select=with_notice, max_rows=40)
    put(_first("/v3/cryptocurrency/listings/latest", lambda r: _param(r, "start") == "1"), "keyless_listings_latest_v3.json", max_rows=25)
    put(_first("/v3/fear-and-greed/historical"), "fear_greed_historical_sample.json", max_rows=40)
    put(_first("/v1/altcoin-season-index/historical"), "altcoin_season_historical_sample.json", max_rows=40)
    put(_first("/v1/global-metrics/quotes/latest"), "global_metrics_latest.json")
    # keyed (Startup) receipts
    for d in ("2013-04-28", "2018-01-07", "2021-11-07"):
        put(_first("/v1/cryptocurrency/listings/historical", lambda r, d=d: _param(r, "date") == d, ("keyed",)), f"listings_historical_{d.replace('-', '_')}.json", max_rows=100)
    put(_first("/v1/global-metrics/quotes/historical", lambda r: _param(r, "time_start").startswith("2018"), ("keyed",)), "global_metrics_historical_sample.json", max_rows=60)
    put(_first("/v2/cryptocurrency/price-performance-stats/latest", modes=("keyed",)), "price_performance_sample.json", max_rows=40)
    for label in ("before", "after", "probe"):
        p = RAW_CACHE / "keyed" / "v1__key__info" / f"key_info_{label}.json.gz"
        if p.exists():
            import gzip, json
            put(json.load(gzip.open(p, "rt")), f"key_info_{label}.json")
    write_credit_ledger(proof_dir, ledger_path)
    written.append("credit_ledger.json")
    build_manifest(proof_dir)
    log.info("proofs: %s", written)
    return written
