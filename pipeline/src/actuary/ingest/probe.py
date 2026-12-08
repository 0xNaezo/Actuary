"""Day-0 preflight: five hypotheses checked on the live API for < 20 credits.

A. Dead ids are present in historical snapshots (survivorship-free archive).
B. /v2/cryptocurrency/info returns notice/date_launched/tags for inactive ids.
C. Real limit and credit_count of listings/historical and map.
D. Keyless map / v3 listings: fields available without a key, CORS, quote[] shape.
E. /v1/key/info shows the Startup plan (450K credits, 600 rpm).
Writes docs/proof/probe_report.json (+ proof files) and returns the report.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Any

import httpx

from ..cmc_client import CmcClient, payload_of
from ..config import BASE_URL, KEYLESS_PREFIX, PROOF_DIR, load_api_settings
from ..normalize import CmcApiError, as_list, extract_usd_quote
from ..receipts import build_manifest, write_proof

log = logging.getLogger("actuary.probe")


async def probe_keyless(report: dict[str, Any]) -> None:
    """Probe D: works without any key."""
    settings = load_api_settings(force_keyless=True)
    async with CmcClient(settings) as kc:
        try:
            rec = await kc.get("/v3/cryptocurrency/listings/latest", {"start": 1, "limit": 10})
            rows = as_list(payload_of(rec).get("data"))
            q = rows[0].get("quote") if rows else None
            report["D_keyless_v3_quote_is_array"] = isinstance(q, list)
            report["D_keyless_v3_usd_price_btc"] = extract_usd_quote(rows[0]).get("price") if rows else None
            write_proof(rec, "keyless_listings_latest_v3.json")
        except CmcApiError as exc:
            report["D_keyless_v3_error"] = str(exc)
        try:
            rec = await kc.get(
                "/v1/cryptocurrency/map",
                {"listing_status": "inactive", "limit": 100, "aux": "first_historical_data,last_historical_data,is_active,status"},
            )
            rows = as_list(payload_of(rec).get("data"))
            report["D_keyless_inactive_rows"] = len(rows)
            report["D_keyless_inactive_has_last_historical_data"] = sum(1 for r in rows if r.get("last_historical_data"))
        except CmcApiError as exc:
            report["D_keyless_map_error"] = str(exc)
    # CORS headers (browser-side keyless use)
    try:
        async with httpx.AsyncClient(timeout=20) as hc:
            r = await hc.get(BASE_URL + KEYLESS_PREFIX + "/v1/global-metrics/quotes/latest", headers={"Origin": "https://example.org"})
            report["D_keyless_cors_allow_origin"] = r.headers.get("access-control-allow-origin")
            report["D_keyless_http_status"] = r.status_code
    except httpx.HTTPError as exc:  # pragma: no cover - network
        report["D_keyless_cors_error"] = str(exc)


async def probe_keyed(report: dict[str, Any]) -> None:
    settings = load_api_settings()
    if settings.keyless:
        report["keyed"] = "skipped: no CMC_PRO_API_KEY in environment/.env"
        return
    async with CmcClient(settings) as c:
        # E
        ki = await c.get("/v1/key/info", {}, name="key_info_probe", use_cache=False)
        plan = (payload_of(ki).get("data") or {}).get("plan") or {}
        report["E_plan"] = {k: plan.get(k) for k in ("credit_limit_monthly", "rate_limit_minute", "credit_limit_daily")}
        report["E_is_startup"] = plan.get("credit_limit_monthly") == 450000
        write_proof(ki, "key_info.json")
        # A
        snap = await c.get(
            "/v1/cryptocurrency/listings/historical",
            {"date": "2018-01-07", "start": 1, "limit": 500, "sort": "cmc_rank"},
            name="probe_2018-01-07_500",
        )
        inactive = await c.get(
            "/v1/cryptocurrency/map",
            {"listing_status": "inactive", "start": 1, "limit": 5000, "sort": "id",
             "aux": "platform,first_historical_data,last_historical_data,is_active,status"},
        )
        snap_ids = {int(r["id"]) for r in as_list(payload_of(snap).get("data"))}
        dead_rows = as_list(payload_of(inactive).get("data"))
        dead_ids = {int(r["id"]) for r in dead_rows}
        report["A_snapshot_rows"] = len(snap_ids)
        report["A_inactive_rows"] = len(dead_ids)
        report["A_dead_in_2018_snapshot"] = len(snap_ids & dead_ids)
        report["A_inactive_has_last_historical_data"] = sum(1 for r in dead_rows if r.get("last_historical_data"))
        report["C_listings_historical_credit_count_500"] = payload_of(snap)["status"].get("credit_count")
        report["C_map_credit_count_5000"] = payload_of(inactive)["status"].get("credit_count")
        write_proof(snap, "listings_historical_2018_01_07.json", max_rows=100)
        write_proof(inactive, "map_inactive_sample.json")
        # B
        sample = sorted(snap_ids & dead_ids)[:10] or sorted(dead_ids)[:10]
        if sample:
            info = await c.get(
                "/v2/cryptocurrency/info",
                {"id": ",".join(map(str, sample)), "skip_invalid": "true", "aux": "urls,logo,description,tags,platform,date_added,notice,status"},
            )
            items = as_list(payload_of(info).get("data"))
            report["B_info_rows"] = len(items)
            report["B_with_notice"] = sum(1 for i in items if i.get("notice"))
            report["B_with_date_launched"] = sum(1 for i in items if i.get("date_launched"))
            write_proof(info, "info_dead_coins_sample.json")


async def run_probe() -> dict[str, Any]:
    report: dict[str, Any] = {"run_at": datetime.now(timezone.utc).isoformat()}
    await probe_keyless(report)
    await probe_keyed(report)
    PROOF_DIR.mkdir(parents=True, exist_ok=True)
    (PROOF_DIR / "probe_report.json").write_text(json.dumps(report, indent=1) + "\n", encoding="utf-8")
    # the probe rewrites receipts: re-hash them so `make verify` keeps passing
    build_manifest(PROOF_DIR)
    return report


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    print(json.dumps(asyncio.run(run_probe()), indent=1))


if __name__ == "__main__":
    main()
