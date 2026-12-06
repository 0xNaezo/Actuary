"""Contour A: the full keyed backfill (run once on the Startup key, ~15-18K credits, ~10 min).

Order: key/info -> map (3 statuses) -> global metrics + F&G -> snapshots (weekly Top-1000 +
monthly extended) -> v2/info for every id -> v3 last quotes of dead ids ->
price-performance-stats for the historical Top-1000 that is still alive -> listings/new,
listings/latest -> key/info again (ledger reconciles with key/info usage).
"""

from __future__ import annotations

import asyncio
import logging

from ..cmc_client import CmcClient
from ..config import load_api_settings
from ..transform.loaders import iter_snapshot_rows
from .fetch_global import fetch_fear_greed, fetch_global_history
from .fetch_map import fetch_all_maps
from .fetch_metadata import fetch_info, fetch_last_quotes
from .fetch_snapshots import fetch_all_snapshots
from .fetch_supplement import fetch_key_info, fetch_listings_latest, fetch_listings_new, fetch_price_performance

log = logging.getLogger("actuary.backfill")


async def backfill(stages: set[str] | None = None) -> None:
    settings = load_api_settings()
    if settings.keyless:
        raise SystemExit("No CMC_PRO_API_KEY found (.env). The keyed backfill needs the Startup key; "
                         "use `make harvest` for the keyless subset.")
    stages = stages or {"map", "global", "snapshots", "info", "quotes", "perf", "latest"}
    async with CmcClient(settings) as c:
        await fetch_key_info(c, "before")
        maps = await fetch_all_maps(c) if stages & {"map", "info", "quotes"} else {}
        if "global" in stages:
            log.info("global days: %d", await fetch_global_history(c))
            log.info("fear&greed rows: %d", await fetch_fear_greed(c))
        if "snapshots" in stages:
            log.info("snapshots: %s", await fetch_all_snapshots(c))
        snap_ids: set[int] = set()
        alive_hist: set[int] = set()
        active_ids = {int(r["id"]) for r in maps.get("active", [])}
        for row in iter_snapshot_rows():
            snap_ids.add(row["cmc_id"])
            if row["cmc_id"] in active_ids:
                alive_hist.add(row["cmc_id"])
        if "info" in stages:
            all_ids = snap_ids | {int(r["id"]) for rows in maps.values() for r in rows}
            await fetch_info(c, sorted(all_ids))
        if "quotes" in stages:
            dead = {int(r["id"]) for s in ("inactive", "untracked") for r in maps.get(s, [])}
            await fetch_last_quotes(c, sorted(dead & snap_ids) + sorted({int(r["id"]) for r in maps.get("inactive", [])}))
        if "perf" in stages:
            top_active = sorted(alive_hist | {int(r["id"]) for r in maps.get("active", []) if (r.get("rank") or 10**9) <= 2500})
            await fetch_price_performance(c, top_active)
        if "latest" in stages:
            await fetch_listings_new(c)
            await fetch_listings_latest(c)
        await fetch_key_info(c, "after")
        log.info("backfill done: %s", c.stats)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    asyncio.run(backfill())


if __name__ == "__main__":
    main()
