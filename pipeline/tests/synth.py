"""Synthetic CMC raw cache for offline end-to-end tests of the keyed (snapshots) tier.

Shapes follow the documented responses: map (with first/last_historical_data), v2 info (dict keyed
by id), v1 listings/historical (quote.USD dict), v1 global-metrics/quotes/historical, v3 quotes
(quote[] array). Numbers are random and carry no meaning: they only exercise the code paths.
"""

from __future__ import annotations

import gzip
import json
from datetime import date, timedelta
from pathlib import Path

import numpy as np

STATUS = {"timestamp": "2026-12-06T00:00:00.000Z", "error_code": 0, "error_message": None, "elapsed": 5, "credit_count": 1}


def _write(root: Path, mode: str, endpoint: str, name: str, params: dict, payload: dict) -> None:
    d = root / mode / endpoint.strip("/").replace("/", "__")
    d.mkdir(parents=True, exist_ok=True)
    rec = {"request": {"method": "GET", "endpoint": endpoint, "params": params, "mode": mode}, "fetched_at": "2026-12-06T00:00:00Z", "response_sha256": "0" * 64, "payload": payload}
    with gzip.open(d / f"{name}.json.gz", "wt") as fh:
        json.dump(rec, fh)


def make_raw_cache(root: Path, n_coins: int = 140, start: date = date(2019, 1, 6), end: date = date(2026, 11, 29), seed: int = 7) -> dict:
    rng = np.random.default_rng(seed)
    weeks = []
    d = start
    while d <= end:
        weeks.append(d)
        d += timedelta(days=7)
    W = len(weeks)
    coins = []
    for i in range(n_coins):
        cid = 1000 + i
        birth_w = int(rng.integers(0, max(1, W - 60))) if i >= 15 else 0
        dies = rng.random() < 0.45 and i >= 5
        death_w = int(min(W - 1, birth_w + rng.integers(20, 300))) if dies else None
        token = bool(rng.random() < 0.6)
        coins.append({"id": cid, "birth_w": birth_w, "death_w": death_w, "token": token, "logm": rng.normal(18 - 0.02 * i, 1.0)})
    snaps_w = {w: [] for w in range(W)}
    for c in coins:
        logm = c["logm"]
        price = float(np.exp(rng.normal(0, 1)))
        pairs = int(rng.integers(5, 200))
        last = c["death_w"] if c["death_w"] is not None else W - 1
        for w in range(c["birth_w"], last + 1):
            logm += rng.normal(0, 0.08) - (0.04 if c["death_w"] is not None and w > last - 40 else 0)
            price *= float(np.exp(rng.normal(0, 0.08)))
            if c["death_w"] is not None and w > last - 52:
                price *= 0.93
                pairs = max(0, pairs - int(rng.integers(0, 4)))
            snaps_w[w].append((c, logm, price, pairs))
    for w, rows in snaps_w.items():
        rows.sort(key=lambda t: -t[1])
        data = []
        for rank, (c, logm, price, pairs) in enumerate(rows, start=1):
            mcap = float(np.exp(logm))
            data.append({
                "id": c["id"], "name": f"Coin{c['id']}", "symbol": f"C{c['id']}", "slug": f"coin-{c['id']}", "cmc_rank": rank,
                "num_market_pairs": pairs, "circulating_supply": mcap / price, "total_supply": mcap / price, "max_supply": None,
                "infinite_supply": False, "date_added": weeks[c["birth_w"]].isoformat() + "T00:00:00.000Z",
                "last_updated": weeks[w].isoformat() + "T23:59:00.000Z", "tags": ["mineable"] if not c["token"] and c["id"] % 3 == 0 else [],
                "platform": {"id": 1027, "name": "Ethereum", "symbol": "ETH", "slug": "ethereum", "token_address": "0x"} if c["token"] else None,
                "quote": {"USD": {"price": price, "volume_24h": mcap * float(rng.uniform(0.001, 0.2)), "market_cap": mcap, "percent_change_7d": 0.0}},
            })
        day = weeks[w]
        _write(root, "keyed", "/v1/cryptocurrency/listings/historical", f"weekly_{day.isoformat()}_1_1000", {"date": day.isoformat(), "start": 1, "limit": 1000}, {"status": STATUS, "data": data})
        if day.day <= 7:  # first Sunday of the month doubles as the monthly snapshot (dated the 1st)
            first = day.replace(day=1)
            _write(root, "keyed", "/v1/cryptocurrency/listings/historical", f"monthly_{first.isoformat()}_1_5000", {"date": first.isoformat(), "start": 1, "limit": 5000}, {"status": STATUS, "data": data})
    # map
    for status in ("active", "inactive"):
        rows = []
        for c in coins:
            alive = c["death_w"] is None
            if (status == "active") != alive:
                continue
            rows.append({
                "id": c["id"], "name": f"Coin{c['id']}", "symbol": f"C{c['id']}", "slug": f"coin-{c['id']}", "rank": None,
                "is_active": 1 if alive else 0, "status": status,
                "first_historical_data": weeks[c["birth_w"]].isoformat() + "T00:00:00.000Z",
                "last_historical_data": (weeks[c["death_w"]] if not alive else end).isoformat() + "T00:00:00.000Z",
                "platform": {"id": 1027, "name": "Ethereum"} if c["token"] else None,
            })
        _write(root, "keyed", "/v1/cryptocurrency/map", f"map_{status}", {"listing_status": status, "start": 1, "limit": 5000}, {"status": STATUS, "data": rows})
    # info
    info = {}
    for c in coins:
        info[str(c["id"])] = {
            "id": c["id"], "name": f"Coin{c['id']}", "symbol": f"C{c['id']}", "category": "token" if c["token"] else "coin",
            "slug": f"coin-{c['id']}", "notice": "This project migrated to a new contract." if c["id"] == 1011 and c["death_w"] else "",
            "tags": (["stablecoin"] if c["id"] == 1001 else []) + (["mineable"] if (not c["token"] and c["id"] % 3 == 0) else []),
            "platform": None, "date_added": weeks[c["birth_w"]].isoformat() + "T00:00:00.000Z", "date_launched": None,
            "infinite_supply": False, "status": "active" if c["death_w"] is None else "inactive",
            "urls": {"website": [f"https://coin{c['id']}.example"]}, "twitter_username": "",
        }
    _write(root, "keyed", "/v2/cryptocurrency/info", "info_all", {"id": "all"}, {"status": STATUS, "data": info})
    # live listing (active coins)
    live = []
    for rank, c in enumerate([c for c in coins if c["death_w"] is None], start=1):
        live.append({"id": c["id"], "name": f"Coin{c['id']}", "symbol": f"C{c['id']}", "slug": f"coin-{c['id']}", "cmc_rank": rank,
                     "num_market_pairs": int(rng.integers(0, 50)), "date_added": weeks[c["birth_w"]].isoformat() + "T00:00:00.000Z",
                     "last_updated": "2026-12-06T00:00:00.000Z", "tags": [], "platform": None,
                     "quote": [{"id": 2781, "symbol": "USD", "price": 1.0, "volume_24h": float(rng.uniform(0, 1e6)), "market_cap": float(rng.uniform(1e4, 1e9))}]})
    _write(root, "keyed", "/v3/cryptocurrency/listings/latest", "latest", {"start": 1, "limit": 5000}, {"status": STATUS, "data": live})
    # global metrics: daily mcap with two booms
    days, d = [], date(2018, 1, 1)
    while d <= end:
        days.append(d)
        d += timedelta(days=1)
    t = np.arange(len(days))
    mcap = 1e12 * (1.5 + np.sin(t / 365.25 * 2 * np.pi / 4)) * np.exp(rng.normal(0, 0.02, len(t)))
    quotes = [{"timestamp": dd.isoformat() + "T23:59:59.999Z", "btc_dominance": 50.0, "eth_dominance": 15.0, "active_cryptocurrencies": 5000,
               "quote": {"USD": {"total_market_cap": float(m), "total_volume_24h": float(m) * 0.05, "altcoin_market_cap": float(m) * 0.5}}} for dd, m in zip(days, mcap)]
    _write(root, "keyed", "/v1/global-metrics/quotes/historical", "daily_all", {"time_start": "2018-01-01", "interval": "daily"}, {"status": STATUS, "data": {"quotes": quotes}})
    return {"coins": coins, "weeks": weeks}
