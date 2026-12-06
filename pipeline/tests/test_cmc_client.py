"""CMC client behaviour against a mocked transport: caching, modes, retries, ledger, no key leaks."""

import asyncio
import json

import httpx
import pytest

from actuary.cmc_client import CmcClient, cache_key
from actuary.config import ApiSettings
from actuary.normalize import CmcApiError

OK = {"status": {"timestamp": "2026-12-06T00:00:00Z", "error_code": 0, "error_message": None, "elapsed": 3, "credit_count": 2}, "data": [{"id": 1}]}


def keyed():
    return ApiSettings(api_key="SECRET-KEY-123", keyless=False, max_rpm=100000, concurrency=2)


def keyless():
    return ApiSettings(api_key=None, keyless=True, max_rpm=100000, concurrency=1)


async def _nosleep(_):
    return None


def run(settings, handler, tmp_path, calls=1, **kw):
    seen = []

    def h(request):
        seen.append(request)
        return handler(request, len(seen))

    async def go():
        async with CmcClient(settings, cache_dir=tmp_path, transport=httpx.MockTransport(h), sleep=_nosleep) as c:
            out = None
            for _ in range(calls):
                out = await c.get("/v1/cryptocurrency/map", {"listing_status": "active"}, **kw)
            return out, c

    rec, client = asyncio.run(go())
    return rec, client, seen


def test_cache_hit_avoids_second_call(tmp_path):
    rec, client, seen = run(keyed(), lambda r, n: httpx.Response(200, json=OK), tmp_path, calls=2)
    assert len(seen) == 1 and client.stats.cache_hits == 1 and rec["payload"]["data"] == [{"id": 1}]


def test_keyed_sends_header_and_root(tmp_path):
    _, _, seen = run(keyed(), lambda r, n: httpx.Response(200, json=OK), tmp_path)
    assert seen[0].headers["X-CMC_PRO_API_KEY"] == "SECRET-KEY-123"
    assert seen[0].url.path == "/v1/cryptocurrency/map"


def test_keyless_prefix_and_no_header(tmp_path):
    _, _, seen = run(keyless(), lambda r, n: httpx.Response(200, json=OK), tmp_path)
    assert "X-CMC_PRO_API_KEY" not in seen[0].headers
    assert seen[0].url.path == "/public-api/v1/cryptocurrency/map"


def test_modes_have_separate_caches(tmp_path):
    run(keyless(), lambda r, n: httpx.Response(200, json=OK), tmp_path)
    _, _, seen = run(keyed(), lambda r, n: httpx.Response(200, json=OK), tmp_path)
    assert len(seen) == 1  # keyless cache must not satisfy a keyed request
    assert (tmp_path / "keyless").exists() and (tmp_path / "keyed").exists()


def test_http200_with_error_code_is_an_error(tmp_path):
    bad = {"status": {"error_code": "1006", "error_message": "plan"}}
    with pytest.raises(CmcApiError):
        run(keyed(), lambda r, n: httpx.Response(200, json=bad), tmp_path, max_attempts=2)


def test_string_zero_error_code_is_success(tmp_path):
    ok = {**OK, "status": {**OK["status"], "error_code": "0"}}
    rec, _, _ = run(keyed(), lambda r, n: httpx.Response(200, json=ok), tmp_path)
    assert rec["payload"]["data"]


def test_minute_limit_then_success(tmp_path):
    def h(r, n):
        if n == 1:
            return httpx.Response(429, json={"status": {"error_code": 1008, "error_message": "minute"}})
        return httpx.Response(200, json=OK)

    rec, client, seen = run(keyed(), h, tmp_path)
    assert len(seen) == 2 and client.stats.retries == 1


def test_anonymous_limit_1022_backs_off(tmp_path):
    def h(r, n):
        if n < 3:
            return httpx.Response(429, json={"status": {"error_code": "1022", "error_message": "anonymous"}})
        return httpx.Response(200, json=OK)

    _, client, seen = run(keyless(), h, tmp_path)
    assert len(seen) == 3 and client.stats.errors["1022"] == 2


def test_plan_not_authorized_is_fatal(tmp_path):
    seen_calls = []

    def h(r, n):
        seen_calls.append(n)
        return httpx.Response(403, json={"status": {"error_code": 1006, "error_message": "plan"}})

    with pytest.raises(CmcApiError) as exc:
        run(keyed(), h, tmp_path)
    assert exc.value.error_code == "1006" and len(seen_calls) == 1


def test_server_error_retries(tmp_path):
    def h(r, n):
        return httpx.Response(500, text="oops") if n < 3 else httpx.Response(200, json=OK)

    _, _, seen = run(keyed(), h, tmp_path)
    assert len(seen) == 3


def test_ledger_has_credits_and_no_key(tmp_path):
    run(keyed(), lambda r, n: httpx.Response(200, json=OK), tmp_path)
    text = (tmp_path / "ledger.jsonl").read_text()
    row = json.loads(text.splitlines()[0])
    assert row["credit_count"] == 2 and row["mode"] == "keyed" and "SECRET-KEY-123" not in text


def test_cache_key_is_order_independent():
    assert cache_key("/a", {"x": 1, "y": 2}) == cache_key("/a", {"y": 2, "x": 1})
    assert cache_key("/a", {"x": 1}) != cache_key("/b", {"x": 1})


def test_backoff_policy():
    assert CmcClient.backoff_seconds(429, "1008", 1) == 61.0
    assert CmcClient.backoff_seconds(429, "1022", 2) >= 60.0
    with pytest.raises(CmcApiError):
        CmcClient.backoff_seconds(429, "1010", 1)
