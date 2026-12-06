"""/v1/cryptocurrency/map for active, inactive and untracked listings (the universe registry)."""

from __future__ import annotations

from typing import Any

from ..cmc_client import CmcClient, payload_of
from ..normalize import as_list

MAP_AUX = "platform,first_historical_data,last_historical_data,is_active,status"


async def fetch_map(client: CmcClient, status: str, page: int = 5000) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    start = 1
    while True:
        rec = await client.get(
            "/v1/cryptocurrency/map",
            {"listing_status": status, "start": start, "limit": page, "sort": "id", "aux": MAP_AUX},
        )
        rows = as_list(payload_of(rec).get("data"))
        out.extend(rows)
        if len(rows) < page:
            return out
        start += page


async def fetch_all_maps(client: CmcClient) -> dict[str, list[dict[str, Any]]]:
    return {s: await fetch_map(client, s) for s in ("active", "inactive", "untracked")}
