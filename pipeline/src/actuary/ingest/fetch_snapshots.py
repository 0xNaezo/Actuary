"""13 years of /v1/cryptocurrency/listings/historical: weekly Top-1000 + monthly extended."""

from __future__ import annotations

from datetime import date
from typing import Any

from ..cmc_client import CmcClient, payload_of
from ..config import MONTHLY_LIMIT, SNAPSHOT_AUX, WEEKLY_LIMIT
from ..normalize import as_list
from .common import gather_progress, monthly_dates, weekly_dates


async def fetch_snapshot(client: CmcClient, d: date, limit: int, cadence: str) -> list[dict[str, Any]]:
    page = min(limit, 5000)
    out: list[dict[str, Any]] = []
    start = 1
    while len(out) < limit:
        rec = await client.get(
            "/v1/cryptocurrency/listings/historical",
            {"date": d.isoformat(), "start": start, "limit": page, "sort": "cmc_rank", "aux": SNAPSHOT_AUX},
            name=f"{cadence}_{d.isoformat()}_{start}_{page}",
        )
        rows = as_list(payload_of(rec).get("data"))
        out.extend(rows)
        if len(rows) < page:
            break
        start += page
    return out


async def fetch_all_snapshots(client: CmcClient, weekly: bool = True, monthly: bool = True) -> dict[str, int]:
    factories = []
    if weekly:
        factories += [lambda d=d: fetch_snapshot(client, d, WEEKLY_LIMIT, "weekly") for d in weekly_dates()]
    if monthly:
        factories += [lambda d=d: fetch_snapshot(client, d, MONTHLY_LIMIT, "monthly") for d in monthly_dates()]
    results = await gather_progress("listings/historical", factories)
    return {"snapshots": len(results), "rows": sum(len(r or []) for r in results)}
