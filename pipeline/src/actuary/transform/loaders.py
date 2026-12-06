"""Read the raw gzip cache (keyed responses win over keyless ones) into flat rows / DataFrames."""

from __future__ import annotations

import glob
import gzip
import json
import os
from pathlib import Path
from typing import Any, Iterator

import pandas as pd

from ..config import RAW_CACHE
from ..normalize import as_list, extract_usd_quote, flatten_listing, fnum, inum, parse_date, parse_ts

MODES = ("keyed", "keyless")


def _slug(path: str) -> str:
    return path.strip("/").replace("/", "__")


def iter_records(endpoint: str, modes=MODES, root: Path | None = None) -> Iterator[tuple[str, Path, dict[str, Any]]]:
    root = Path(root or RAW_CACHE)
    for mode in modes:
        for f in sorted(glob.glob(str(root / mode / _slug(endpoint) / "*.json.gz"))):
            with gzip.open(f, "rt", encoding="utf-8") as fh:
                yield mode, Path(f), json.load(fh)


def has_mode(endpoint: str, mode: str, root: Path | None = None) -> bool:
    root = Path(root or RAW_CACHE)
    d = root / mode / _slug(endpoint)
    return d.exists() and any(d.glob("*.json.gz"))


# ---------------------------------------------------------------------------- map
def load_map(root: Path | None = None) -> pd.DataFrame:
    rows: dict[int, dict[str, Any]] = {}
    for mode in ("keyless", "keyed"):  # keyed last so it overrides
        for _, _, rec in iter_records("/v1/cryptocurrency/map", (mode,), root):
            for r in as_list(rec["payload"].get("data")):
                cid = inum(r.get("id"))
                if cid is None:
                    continue
                p = r.get("platform") if isinstance(r.get("platform"), dict) else None
                prev = rows.get(cid, {})
                rows[cid] = {
                    "cmc_id": cid,
                    "name": r.get("name"),
                    "symbol": r.get("symbol"),
                    "slug": r.get("slug"),
                    "listing_status": r.get("status") or rec["request"]["params"].get("listing_status"),
                    "is_active": bool(r.get("is_active")),
                    "map_rank": inum(r.get("rank")),
                    "first_historical_data": parse_ts(r.get("first_historical_data")) or prev.get("first_historical_data"),
                    "last_historical_data": parse_ts(r.get("last_historical_data")) or prev.get("last_historical_data"),
                    "platform_id": inum(p.get("id")) if p else None,
                    "platform_name": p.get("name") if p else None,
                    "map_source": mode,
                }
    return pd.DataFrame(list(rows.values()))


# --------------------------------------------------------------------------- info
def _domain(urls: Any) -> str | None:
    if not isinstance(urls, dict):
        return None
    sites = urls.get("website") or []
    if not sites:
        return None
    s = str(sites[0]).lower().split("//")[-1].split("/")[0]
    return s[4:] if s.startswith("www.") else s


def load_info(root: Path | None = None) -> pd.DataFrame:
    rows: dict[int, dict[str, Any]] = {}
    for mode in ("keyless", "keyed"):
        for _, _, rec in iter_records("/v2/cryptocurrency/info", (mode,), root):
            for r in as_list(rec["payload"].get("data")):
                cid = inum(r.get("id"))
                if cid is None:
                    continue
                tags = [t for t in (r.get("tags") or []) if isinstance(t, str)]
                urls = r.get("urls") or {}
                rows[cid] = {
                    "cmc_id": cid,
                    "category": r.get("category"),
                    "info_status": r.get("status"),
                    "date_added": parse_ts(r.get("date_added")),
                    "date_launched": parse_ts(r.get("date_launched")),
                    "notice": (r.get("notice") or "").strip() or None,
                    "tags": tags,
                    "infinite_supply": bool(r.get("infinite_supply")) if r.get("infinite_supply") is not None else None,
                    "logo": r.get("logo"),
                    "website_domain": _domain(urls),
                    "twitter_username": (r.get("twitter_username") or "").strip().lower() or None,
                    "source_code": ((urls.get("source_code") or [None])[0]) if isinstance(urls, dict) else None,
                    "info_platform_name": (r.get("platform") or {}).get("name") if isinstance(r.get("platform"), dict) else None,
                }
    return pd.DataFrame(list(rows.values()))


# ------------------------------------------------------------------- v3 quotes
def _quote_rows(endpoint: str, root: Path | None) -> pd.DataFrame:
    rows: dict[int, dict[str, Any]] = {}
    for mode in ("keyless", "keyed"):
        for _, _, rec in iter_records(endpoint, (mode,), root):
            ts = (rec["payload"].get("status") or {}).get("timestamp")
            for r in as_list(rec["payload"].get("data")):
                flat = flatten_listing(r)
                if flat["cmc_id"] is None:
                    continue
                q = extract_usd_quote(r)
                # For inactive coins the TOP-LEVEL last_updated is the last historical data point,
                # while quote[].last_updated is always "now" (and price is null). If the top-level
                # value is within 2 days of the server timestamp the coin simply has no history.
                server_ts = parse_ts(ts)
                top = flat["last_updated"]
                historical = bool(top and server_ts and (server_ts - top).total_seconds() > 2 * 86400)
                flat.update(
                    is_active_q=r.get("is_active"),
                    quote_last_updated=top if historical else None,
                    q_has_history=historical,
                    cex_volume_24h=fnum(q.get("cex_volume_24h")),
                    dex_volume_24h=fnum(q.get("dex_volume_24h")),
                    percent_change_24h=fnum(q.get("percent_change_24h")),
                    tags_q=[t if isinstance(t, str) else (t or {}).get("slug") for t in (r.get("tags") or [])],
                    status_timestamp=ts,
                )
                rows[flat["cmc_id"]] = flat
    return pd.DataFrame(list(rows.values()))


def load_last_quotes(root: Path | None = None) -> pd.DataFrame:
    return _quote_rows("/v3/cryptocurrency/quotes/latest", root)


def load_listings_latest(root: Path | None = None) -> pd.DataFrame:
    return _quote_rows("/v3/cryptocurrency/listings/latest", root)


# ---------------------------------------------------------------- snapshots
def iter_snapshot_rows(root: Path | None = None) -> Iterator[dict[str, Any]]:
    """Keyed /v1/cryptocurrency/listings/historical cache: files named <cadence>_<date>_<start>_<limit>."""
    for _, path, rec in iter_records("/v1/cryptocurrency/listings/historical", ("keyed",), root):
        name = path.name.split(".")[0]
        parts = name.split("_")
        if parts[0] not in ("weekly", "monthly"):
            continue
        d = parse_date(parts[1])
        for r in as_list(rec["payload"].get("data")):
            flat = flatten_listing(r)
            if flat["cmc_id"] is None:
                continue
            flat["snapshot_date"] = d
            flat["cadence"] = parts[0]
            yield flat


def load_snapshots(root: Path | None = None) -> pd.DataFrame:
    df = pd.DataFrame(iter_snapshot_rows(root))
    if df.empty:
        return df
    df = df.drop_duplicates(["snapshot_date", "cadence", "cmc_id"])
    return df.sort_values(["snapshot_date", "cadence", "cmc_rank"]).reset_index(drop=True)


# ------------------------------------------------------------------- macro
def load_global_daily(root: Path | None = None) -> pd.DataFrame:
    rows = {}
    for _, _, rec in iter_records("/v1/global-metrics/quotes/historical", ("keyed",), root):
        data = rec["payload"].get("data") or {}
        for q in data.get("quotes") or []:
            d = parse_date(q.get("timestamp"))
            usd = extract_usd_quote(q)
            rows[d] = {
                "metric_date": d,
                "total_market_cap_usd": fnum(usd.get("total_market_cap")),
                "altcoin_market_cap_usd": fnum(usd.get("altcoin_market_cap")),
                "total_volume_24h_usd": fnum(usd.get("total_volume_24h")),
                "btc_dominance": fnum(q.get("btc_dominance")),
                "eth_dominance": fnum(q.get("eth_dominance")),
                "active_cryptocurrencies": inum(q.get("active_cryptocurrencies")),
            }
    return pd.DataFrame(list(rows.values())).sort_values("metric_date").reset_index(drop=True) if rows else pd.DataFrame()


def load_fear_greed(root: Path | None = None) -> pd.DataFrame:
    rows = {}
    for _, _, rec in iter_records("/v3/fear-and-greed/historical", MODES, root):
        for r in as_list(rec["payload"].get("data")):
            d = parse_date(r.get("timestamp"))
            if d:
                rows[d] = {"metric_date": d, "fear_greed_value": inum(r.get("value")), "fear_greed_class": r.get("value_classification")}
    return pd.DataFrame(list(rows.values())).sort_values("metric_date").reset_index(drop=True) if rows else pd.DataFrame()


def load_price_performance(root: Path | None = None) -> pd.DataFrame:
    rows = {}
    for _, _, rec in iter_records("/v2/cryptocurrency/price-performance-stats/latest", ("keyed",), root):
        for r in as_list(rec["payload"].get("data")):
            cid = inum(r.get("id"))
            at = ((r.get("periods") or {}).get("all_time") or {})
            q = extract_usd_quote(at)
            high, close = fnum(q.get("high")), fnum(q.get("close"))
            rows[cid] = {
                "cmc_id": cid,
                "ath_usd": high,
                "ath_timestamp": parse_ts(at.get("high_timestamp")),
                "ath_drawdown_pct": (1 - close / high) if high and close is not None and high > 0 else None,
            }
    return pd.DataFrame(list(rows.values()))


def load_global_latest(root: Path | None = None) -> dict[str, Any] | None:
    best = None
    for _, _, rec in iter_records("/v1/global-metrics/quotes/latest", MODES, root):
        best = rec
    return best


def file_size_mb(p: str | os.PathLike) -> float:
    return os.path.getsize(p) / 1e6
