"""Response normalizers. CMC returns the same domain object in different shapes
depending on endpoint version, so every parser goes through these helpers."""

from __future__ import annotations

import math
from datetime import date, datetime, timezone
from typing import Any


class CmcApiError(RuntimeError):
    def __init__(self, http_status: int, error_code: str, message: str, endpoint: str = ""):
        super().__init__(f"CMC API error {http_status}/{error_code} on {endpoint}: {message}")
        self.http_status = http_status
        self.error_code = error_code
        self.message = message
        self.endpoint = endpoint


def status_ok(payload: dict[str, Any]) -> bool:
    """HTTP 200 can still carry an error: error_code may be int 0 or str "0"."""
    status = payload.get("status") or {}
    return str(status.get("error_code", "0")) == "0"


def extract_usd_quote(item: dict[str, Any], currency: str = "USD") -> dict[str, Any]:
    """Return the USD quote object regardless of API version.

    v1/v2 and listings/historical: quote = {"USD": {...}}
    v3 listings/latest, quotes/latest: quote = [{"id": 2781, "symbol": "USD", ...}]
    """
    quote = item.get("quote")
    if quote is None:
        return {}
    if isinstance(quote, dict):
        q = quote.get(currency)
        if isinstance(q, dict):
            return q
        # Some historical payloads nest one more level by id ("2781").
        for v in quote.values():
            if isinstance(v, dict) and (v.get("symbol") == currency or str(v.get("id")) == "2781"):
                return v
        return {}
    if isinstance(quote, list):
        for q in quote:
            if isinstance(q, dict) and (q.get("symbol") == currency or str(q.get("id")) == "2781"):
                return q
        return quote[0] if quote and isinstance(quote[0], dict) else {}
    return {}


def as_list(data: Any) -> list[dict[str, Any]]:
    """v1/v2 quotes/info return dict keyed by id; v3 returns arrays. Normalize to a list."""
    if data is None:
        return []
    if isinstance(data, list):
        return [d for d in data if isinstance(d, dict)]
    if isinstance(data, dict):
        out: list[dict[str, Any]] = []
        for v in data.values():
            if isinstance(v, dict):
                out.append(v)
            elif isinstance(v, list):  # symbol lookups return arrays per key
                out.extend(x for x in v if isinstance(x, dict))
        return out
    return []


def parse_ts(value: Any) -> datetime | None:
    if value in (None, "", 0):
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, (int, float)):
        if not math.isfinite(value):
            return None
        sec = value / 1000 if value > 1e11 else value
        return datetime.fromtimestamp(sec, tz=timezone.utc)
    s = str(value).strip()
    if s.isdigit():
        return parse_ts(int(s))
    s = s.replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(s)
    except ValueError:
        try:
            dt = datetime.strptime(s[:10], "%Y-%m-%d")
        except ValueError:
            return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def parse_date(value: Any) -> date | None:
    dt = parse_ts(value)
    return dt.date() if dt else None


def fnum(value: Any) -> float | None:
    """Float or None; rejects NaN/inf and non-numeric strings."""
    if value is None or isinstance(value, bool):
        return None
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def inum(value: Any) -> int | None:
    f = fnum(value)
    return int(f) if f is not None else None


def platform_id(item: dict[str, Any]) -> int | None:
    p = item.get("platform")
    if isinstance(p, dict):
        return inum(p.get("id"))
    return None


def platform_name(item: dict[str, Any]) -> str | None:
    p = item.get("platform")
    if isinstance(p, dict):
        return p.get("name")
    return None


def flatten_listing(item: dict[str, Any]) -> dict[str, Any]:
    """One row of listings/historical (v1) or listings/latest (v3) to a flat record."""
    q = extract_usd_quote(item)
    tags = item.get("tags") or []
    tag_slugs = [t if isinstance(t, str) else (t or {}).get("slug", "") for t in tags]
    return {
        "cmc_id": inum(item.get("id")),
        "name": item.get("name"),
        "symbol": item.get("symbol"),
        "slug": item.get("slug"),
        "cmc_rank": inum(item.get("cmc_rank")),
        "num_market_pairs": inum(item.get("num_market_pairs")),
        "circulating_supply": fnum(item.get("circulating_supply")),
        "total_supply": fnum(item.get("total_supply")),
        "max_supply": fnum(item.get("max_supply")),
        "infinite_supply": bool(item.get("infinite_supply")) if item.get("infinite_supply") is not None else None,
        "date_added": parse_ts(item.get("date_added")),
        "last_updated": parse_ts(item.get("last_updated")),
        "is_mineable": "mineable" in tag_slugs,
        "platform_id": platform_id(item),
        "platform_name": platform_name(item),
        "price_usd": fnum(q.get("price")),
        "volume_24h_usd": fnum(q.get("volume_24h")),
        "market_cap_usd": fnum(q.get("market_cap")),
        "percent_change_7d": fnum(q.get("percent_change_7d")),
    }
