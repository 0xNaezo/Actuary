"""Keyless harvest: everything the anonymous `/public-api` tier can give for the life tables.

Runs serially and slowly (the anonymous pool is per-IP). Fully resumable through the
file cache, so it can be interrupted and restarted at zero cost.

Order (most valuable first):
  1. /v1/cryptocurrency/map          active + inactive + untracked (universe & status)
  2. /v3/cryptocurrency/listings/latest  current rank / pairs / mcap of every active coin
  3. /v3/cryptocurrency/quotes/latest    last quote of inactive coins (last_updated = death proxy)
  4. /v2/cryptocurrency/info             date_added, date_launched, notice, tags, category, urls
  5. /v3/fear-and-greed/historical, /v3/index/cmc100-latest,
     /v1/altcoin-season-index/historical, /v1/global-metrics/quotes/latest
"""

from __future__ import annotations

import argparse
import asyncio
import logging
from typing import Any

from ..cmc_client import CmcClient, payload_of
from ..config import load_api_settings
from ..normalize import CmcApiError, as_list, extract_usd_quote, fnum, parse_ts

log = logging.getLogger("actuary.harvest")

MAP_AUX = "platform,first_historical_data,last_historical_data,is_active,status"
INFO_AUX = "urls,logo,description,tags,platform,date_added,notice,status"
LISTINGS_AUX = "num_market_pairs,cmc_rank,date_added,tags,platform,max_supply,circulating_supply,total_supply"


async def fetch_map_all(client: CmcClient, status: str, page: int = 5000) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    start = 1
    while True:
        rec = await client.get(
            "/v1/cryptocurrency/map",
            {"listing_status": status, "start": start, "limit": page, "sort": "id", "aux": MAP_AUX},
        )
        rows = as_list(payload_of(rec).get("data"))
        out.extend(rows)
        log.info("map %s start=%d -> %d rows (total %d)", status, start, len(rows), len(out))
        if len(rows) < page:
            return out
        start += page


async def fetch_listings_latest(client: CmcClient, page: int = 5000) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    start = 1
    while True:
        rec = await client.get(
            "/v3/cryptocurrency/listings/latest",
            {"start": start, "limit": page, "aux": LISTINGS_AUX},
        )
        rows = as_list(payload_of(rec).get("data"))
        out.extend(rows)
        log.info("listings/latest start=%d -> %d rows", start, len(rows))
        if len(rows) < page:
            return out
        start += page


async def fetch_by_ids(
    client: CmcClient, path: str, ids: list[int], batch: int, extra: dict[str, Any], label: str, failed: list[int] | None = None
) -> list[dict[str, Any]]:
    """Fetch ids in batches. A batch that still fails after the client's retries is logged and its
    ids are appended to `failed`, so the caller can report an incomplete harvest."""
    done = 0
    i = 0
    records: list[dict[str, Any]] = []
    while i < len(ids):
        chunk = ids[i : i + batch]
        params = {"id": ",".join(str(x) for x in chunk), "skip_invalid": "true", **extra}
        try:
            records.append(await client.get(path, params))
        except CmcApiError as exc:
            if exc.http_status == 400 and batch > 25:
                batch //= 2
                log.warning("%s: 400 with batch=%d, halving", label, batch * 2)
                continue
            log.error("%s: giving up on chunk %d: %s", label, i, exc)
            if failed is not None:
                failed.extend(chunk)
        done += len(chunk)
        i += len(chunk)
        log.info("%s: %d/%d ids", label, done, len(ids))
    return records


def ids_with_history(records: list[dict[str, Any]]) -> list[int]:
    """Ids whose v3 quote shows market data at some point: a top-level last_updated well before the
    server timestamp (a frozen last data point) or a positive price."""
    out = set()
    for rec in records:
        payload = payload_of(rec)
        server = parse_ts((payload.get("status") or {}).get("timestamp"))
        for r in as_list(payload.get("data")):
            top = parse_ts(r.get("last_updated"))
            price = fnum(extract_usd_quote(r).get("price"))
            if (top and server and (server - top).total_seconds() > 2 * 86400) or (price and price > 0):
                out.add(int(r["id"]))
    return sorted(out)


async def harvest(stages: set[str], batch: int = 200, big_batch: int = 400) -> None:
    settings = load_api_settings(force_keyless=True)
    failed: list[int] = []
    async with CmcClient(settings) as client:
        maps: dict[str, list[dict[str, Any]]] = {}
        if stages & {"map", "quotes", "info", "uquotes", "uinfo"}:
            for status in ("active", "inactive", "untracked"):
                maps[status] = await fetch_map_all(client, status)
        if "listings" in stages:
            await fetch_listings_latest(client)
        if "macro" in stages:
            for start in range(1, 5001, 500):
                rec = await client.get("/v3/fear-and-greed/historical", {"start": start, "limit": 500})
                if len(as_list(payload_of(rec).get("data"))) < 500:
                    break
            for path, params in (
                ("/v1/altcoin-season-index/historical", {"limit": 5000}),
                ("/v3/index/cmc100-latest", {}),
                ("/v1/global-metrics/quotes/latest", {}),
            ):
                try:
                    await client.get(path, params)
                except CmcApiError as exc:  # macro context is optional
                    log.warning("macro %s failed: %s", path, exc)
        if "quotes" in stages:
            inactive = sorted(int(r["id"]) for r in maps.get("inactive", []))
            await fetch_by_ids(client, "/v3/cryptocurrency/quotes/latest", inactive, batch, {}, "quotes(inactive)", failed)
        if "info" in stages:
            inactive = sorted(int(r["id"]) for r in maps.get("inactive", []))
            active = sorted(int(r["id"]) for r in maps.get("active", []))
            await fetch_by_ids(client, "/v2/cryptocurrency/info", inactive + active, batch, {"aux": INFO_AUX}, "info", failed)
        untracked = sorted(int(r["id"]) for r in maps.get("untracked", []))
        uq: list[dict[str, Any]] = []
        if stages & {"uquotes", "uinfo"}:
            # uinfo needs the untracked quotes to know which ids ever traded (cached after uquotes)
            uq = await fetch_by_ids(client, "/v3/cryptocurrency/quotes/latest", untracked, big_batch, {}, "quotes(untracked)", failed)
        if "uinfo" in stages:
            # metadata only for untracked coins with market history: the rest never traded on CMC
            # and are dropped from the life tables anyway (dropped.never_traded)
            traded = ids_with_history(uq)
            log.info("untracked with market history: %d of %d", len(traded), len(untracked))
            await fetch_by_ids(client, "/v2/cryptocurrency/info", traded, big_batch, {"aux": INFO_AUX}, "info(untracked)", failed)
        log.info("harvest done: %s", client.stats)
    if failed:
        # finished batches are cached, so a rerun only refetches what is missing
        raise SystemExit(f"harvest incomplete: {len(set(failed))} ids failed after retries (first: {sorted(set(failed))[:10]}). Run it again.")


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description="Keyless CMC harvest (slow, resumable)")
    ap.add_argument("--stages", default="map,listings,macro,quotes,info,uquotes,uinfo")
    ap.add_argument("--batch", type=int, default=200)
    ap.add_argument("--big-batch", type=int, default=400)
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    asyncio.run(harvest(set(args.stages.split(",")), args.batch, args.big_batch))


if __name__ == "__main__":
    main()
