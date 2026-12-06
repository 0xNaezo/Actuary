"""ATH drawdown (/v2/cryptocurrency/price-performance-stats/latest), newborns (/v1/cryptocurrency/listings/new),
the live v3 listing and key usage (/v1/key/info)."""

from __future__ import annotations

from ..cmc_client import CmcClient
from .common import chunks, gather_progress


async def fetch_price_performance(client: CmcClient, ids: list[int], batch: int = 100) -> int:
    ids = sorted(set(int(i) for i in ids))
    factories = [
        lambda c=c: client.get(
            "/v2/cryptocurrency/price-performance-stats/latest",
            {"id": ",".join(map(str, c)), "time_period": "all_time", "skip_invalid": "true"},
        )
        for c in chunks(ids, batch)
    ]
    await gather_progress("price-performance-stats", factories)
    return len(ids)


async def fetch_listings_new(client: CmcClient) -> None:
    await client.get("/v1/cryptocurrency/listings/new", {"start": 1, "limit": 250})


async def fetch_listings_latest(client: CmcClient) -> None:
    aux = "num_market_pairs,cmc_rank,date_added,tags,platform,max_supply,circulating_supply,total_supply"
    for start in (1, 5001):
        await client.get("/v3/cryptocurrency/listings/latest", {"start": start, "limit": 5000, "aux": aux})


async def fetch_key_info(client: CmcClient, label: str) -> dict:
    rec = await client.get("/v1/key/info", {}, name=f"key_info_{label}", use_cache=False)
    return rec
