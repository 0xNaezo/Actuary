"""Async CoinMarketCap Pro API client.

* Works in two modes: keyed (Startup key from .env) and keyless (`/public-api` prefix).
* Idempotent gzip file cache: a re-run never spends a credit twice.
* Token-bucket style pacing (min interval between request starts) + semaphore.
* Error handling per the CMC guide: 1008 -> wait 61 s, 1011/5xx -> exponential backoff,
  1022 (anonymous pool exhausted, undocumented) -> slow backoff, 401/403 -> stop.
* Every network call is appended to a credit ledger (never the key itself).
"""

from __future__ import annotations

import asyncio
import gzip
import hashlib
import json
import random
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from .config import BASE_URL, KEYLESS_PREFIX, RAW_CACHE, ApiSettings, load_api_settings
from .normalize import CmcApiError, status_ok

FATAL_HTTP = {400, 401, 402, 403}


def _slug(path: str) -> str:
    return path.strip("/").replace("/", "__")


def cache_key(path: str, params: dict[str, Any] | None, body: Any = None) -> str:
    canon = json.dumps({"p": path, "q": sorted((params or {}).items()), "b": body}, sort_keys=True, default=str)
    return hashlib.sha1(canon.encode()).hexdigest()[:20]


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


@dataclass
class LedgerEntry:
    endpoint: str
    params: dict[str, Any]
    mode: str
    http_status: int
    error_code: str
    timestamp: str
    elapsed_ms: int
    server_elapsed: int | None
    credit_count: int | None
    response_sha256: str
    attempts: int
    error_message: str | None = None  # server text of a failed call (never contains the key)

    def to_json(self) -> str:
        return json.dumps(self.__dict__, sort_keys=True, default=str)


@dataclass
class ClientStats:
    network_calls: int = 0
    cache_hits: int = 0
    credits: int = 0
    retries: int = 0
    errors: dict[str, int] = field(default_factory=dict)


class CmcClient:
    def __init__(
        self,
        settings: ApiSettings | None = None,
        cache_dir: Path = RAW_CACHE,
        ledger_path: Path | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
        sleep=asyncio.sleep,
    ) -> None:
        self.settings = settings or load_api_settings()
        # Keyed and keyless responses never share a cache: keyless strips some fields.
        self.cache_dir = Path(cache_dir) / ("keyless" if self.settings.keyless else "keyed")
        self.ledger_path = ledger_path or (Path(cache_dir) / "ledger.jsonl")
        self._transport = transport
        self._sleep = sleep
        self._sem = asyncio.Semaphore(self.settings.concurrency)
        self._pace_lock = asyncio.Lock()
        self._min_interval = 60.0 / max(1, self.settings.max_rpm)
        self._next_slot = 0.0
        self.stats = ClientStats()
        self._client: httpx.AsyncClient | None = None

    @property
    def mode(self) -> str:
        return "keyless" if self.settings.keyless else "keyed"

    async def __aenter__(self) -> "CmcClient":
        headers = {"Accept": "application/json", "Accept-Encoding": "gzip", "User-Agent": "actuary-research/1.0"}
        if not self.settings.keyless and self.settings.api_key:
            headers["X-CMC_PRO_API_KEY"] = self.settings.api_key
        self._client = httpx.AsyncClient(headers=headers, timeout=60.0, transport=self._transport)
        return self

    async def __aexit__(self, *exc) -> None:
        if self._client:
            await self._client.aclose()

    # ------------------------------------------------------------------ cache
    def cache_path(self, path: str, params: dict[str, Any] | None, body: Any = None, name: str | None = None) -> Path:
        key = name or cache_key(path, params, body)
        return self.cache_dir / _slug(path) / f"{key}.json.gz"

    def read_cache(self, p: Path) -> dict[str, Any] | None:
        if not p.exists():
            return None
        with gzip.open(p, "rt", encoding="utf-8") as fh:
            return json.load(fh)

    def write_cache(self, p: Path, record: dict[str, Any]) -> None:
        p.parent.mkdir(parents=True, exist_ok=True)
        tmp = p.with_suffix(".tmp")
        with gzip.open(tmp, "wt", encoding="utf-8") as fh:
            json.dump(record, fh, separators=(",", ":"))
        tmp.replace(p)

    # ----------------------------------------------------------------- pacing
    async def _pace(self) -> None:
        async with self._pace_lock:
            now = time.monotonic()
            wait = self._next_slot - now
            if wait > 0:
                await self._sleep(wait)
            self._next_slot = max(now, self._next_slot) + self._min_interval

    def _ledger(self, entry: LedgerEntry) -> None:
        self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.ledger_path, "a", encoding="utf-8") as fh:
            fh.write(entry.to_json() + "\n")

    # ------------------------------------------------------------------- core
    async def get(
        self,
        path: str,
        params: dict[str, Any] | None = None,
        *,
        name: str | None = None,
        use_cache: bool = True,
        method: str = "GET",
        json_body: Any = None,
        max_attempts: int = 8,
    ) -> dict[str, Any]:
        """Fetch one endpoint. Returns the cached record {request, fetched_at, mode, payload}."""
        params = {k: v for k, v in (params or {}).items() if v is not None}
        cpath = self.cache_path(path, params, json_body, name)
        if use_cache:
            cached = self.read_cache(cpath)
            if cached is not None:
                self.stats.cache_hits += 1
                return cached
        assert self._client is not None, "use `async with CmcClient()`"
        url = BASE_URL + (KEYLESS_PREFIX if self.settings.keyless else "") + path
        attempt = 0
        async with self._sem:
            while True:
                attempt += 1
                await self._pace()
                t0 = time.monotonic()
                try:
                    if method == "POST":
                        resp = await self._client.post(url, params=params, json=json_body)
                    else:
                        resp = await self._client.get(url, params=params)
                except (httpx.TransportError, httpx.TimeoutException) as exc:
                    if attempt >= max_attempts:
                        raise CmcApiError(0, "network", str(exc), path) from exc
                    self.stats.retries += 1
                    await self._sleep(min(30, 2 ** attempt) + random.random())
                    continue
                elapsed_ms = int((time.monotonic() - t0) * 1000)
                raw = resp.content
                try:
                    payload = resp.json()
                except ValueError:
                    payload = {"status": {"error_code": str(resp.status_code), "error_message": raw[:200].decode("utf-8", "replace")}}
                status = payload.get("status") or {}
                code = str(status.get("error_code", resp.status_code if resp.status_code != 200 else 0))
                self.stats.network_calls += 1
                self._ledger(
                    LedgerEntry(
                        endpoint=path,
                        params=params,
                        mode=self.mode,
                        http_status=resp.status_code,
                        error_code=code,
                        timestamp=str(status.get("timestamp") or datetime.now(timezone.utc).isoformat()),
                        elapsed_ms=elapsed_ms,
                        server_elapsed=status.get("elapsed"),
                        credit_count=status.get("credit_count"),
                        response_sha256=sha256_bytes(raw),
                        attempts=attempt,
                        error_message=None if code == "0" else str(status.get("error_message") or "")[:200],
                    )
                )
                if resp.status_code == 200 and status_ok(payload):
                    self.stats.credits += int(status.get("credit_count") or 0)
                    record = {
                        "request": {"method": method, "endpoint": path, "params": params, "body": json_body, "mode": self.mode},
                        "fetched_at": datetime.now(timezone.utc).isoformat(),
                        "response_sha256": sha256_bytes(raw),
                        "payload": payload,
                    }
                    self.write_cache(cpath, record)
                    return record
                self.stats.errors[code] = self.stats.errors.get(code, 0) + 1
                msg = str(status.get("error_message") or "")
                if resp.status_code in FATAL_HTTP and code != "1022":
                    raise CmcApiError(resp.status_code, code, msg, path)
                if attempt >= max_attempts:
                    raise CmcApiError(resp.status_code, code, msg, path)
                self.stats.retries += 1
                await self._sleep(self.backoff_seconds(resp.status_code, code, attempt))

    @staticmethod
    def backoff_seconds(http_status: int, code: str, attempt: int) -> float:
        if code == "1008":  # minute limit
            return 61.0
        if code == "1022":  # anonymous (keyless) pool exhausted for this IP
            return min(300.0, 30.0 * attempt) + random.random() * 5
        if code in ("1009", "1010"):  # daily / monthly cap: nothing to wait for
            raise CmcApiError(http_status, code, "credit cap reached", "")
        return min(16.0, 2 ** (attempt - 1)) + random.random()


def payload_of(record: dict[str, Any]) -> dict[str, Any]:
    return record.get("payload", record)


def run(coro):
    return asyncio.run(coro)
