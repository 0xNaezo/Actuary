"""/v2/cryptocurrency/info for every id seen in the map or in any snapshot (notice, tags, urls)."""

from __future__ import annotations

from ..cmc_client import CmcClient
from .common import chunks, gather_progress

INFO_AUX = "urls,logo,description,tags,platform,date_added,notice,status"


async def fetch_info(client: CmcClient, ids: list[int], batch: int = 200) -> int:
    ids = sorted(set(int(i) for i in ids))
    factories = [
        lambda c=c: client.get("/v2/cryptocurrency/info", {"id": ",".join(map(str, c)), "skip_invalid": "true", "aux": INFO_AUX})
        for c in chunks(ids, batch)
    ]
    await gather_progress("v2/info", factories)
    return len(ids)


async def fetch_last_quotes(client: CmcClient, ids: list[int], batch: int = 200) -> int:
    """v3 quotes/latest keeps returning the last quote of coins that went inactive
    (changelog v1.17.0): num_market_pairs / volume / last_updated at death."""
    ids = sorted(set(int(i) for i in ids))
    factories = [
        lambda c=c: client.get("/v3/cryptocurrency/quotes/latest", {"id": ",".join(map(str, c)), "skip_invalid": "true"})
        for c in chunks(ids, batch)
    ]
    await gather_progress("v3/quotes/latest", factories)
    return len(ids)
