"""Macro regime: /v1/global-metrics/quotes/historical (daily since 2013) + Fear & Greed."""

from __future__ import annotations

from datetime import date

from ..cmc_client import CmcClient, payload_of
from ..config import FREEZE_DATE, HISTORY_START
from ..normalize import as_list

GLOBAL_AUX = (
    "btc_dominance,eth_dominance,active_cryptocurrencies,active_exchanges,active_market_pairs,"
    "total_volume_24h,total_volume_24h_reported,altcoin_market_cap,altcoin_volume_24h"
)


async def fetch_global_history(client: CmcClient) -> int:
    n = 0
    for year in range(HISTORY_START.year, FREEZE_DATE.year + 1):
        start = max(HISTORY_START, date(year, 1, 1))
        end = min(FREEZE_DATE, date(year, 12, 31))
        rec = await client.get(
            "/v1/global-metrics/quotes/historical",
            {"time_start": start.isoformat(), "time_end": end.isoformat(), "interval": "daily", "aux": GLOBAL_AUX},
            # the name carries both ends so a later freeze date refetches the current year
            name=f"daily_{start.isoformat()}_{end.isoformat()}",
        )
        n += len((payload_of(rec).get("data") or {}).get("quotes") or [])
    return n


async def fetch_fear_greed(client: CmcClient) -> int:
    n = 0
    for start in range(1, 10001, 500):
        rec = await client.get("/v3/fear-and-greed/historical", {"start": start, "limit": 500})
        rows = as_list(payload_of(rec).get("data"))
        n += len(rows)
        if len(rows) < 500:
            break
    return n
