"""Parsers for every CMC response shape we rely on."""

import math
from datetime import datetime, timezone

import pytest

from actuary.normalize import as_list, extract_usd_quote, flatten_listing, fnum, inum, parse_date, parse_ts, platform_id, platform_name, status_ok

V1_ITEM = {
    "id": 1, "name": "Bitcoin", "symbol": "BTC", "slug": "bitcoin", "cmc_rank": 1, "num_market_pairs": 9000,
    "circulating_supply": 19e6, "total_supply": 19e6, "max_supply": 21e6, "infinite_supply": False,
    "date_added": "2013-04-28T00:00:00.000Z", "last_updated": "2018-01-07T23:59:00.000Z", "tags": ["mineable"], "platform": None,
    "quote": {"USD": {"price": 16477.6, "volume_24h": 1.3e10, "market_cap": 2.77e11, "percent_change_7d": 18.1}},
}
V3_ITEM = {
    "id": 1027, "name": "Ethereum", "symbol": "ETH", "slug": "ethereum", "cmc_rank": 2, "num_market_pairs": 10000,
    "tags": [{"slug": "pos", "name": "PoS"}], "platform": None,
    "quote": [{"id": 2781, "symbol": "USD", "price": 3000.0, "volume_24h": 1e10, "market_cap": 3.6e11, "percent_change_7d": -2.0}],
}


def test_v1_quote_dict():
    assert extract_usd_quote(V1_ITEM)["price"] == 16477.6


def test_v3_quote_array():
    assert extract_usd_quote(V3_ITEM)["price"] == 3000.0


def test_v3_quote_array_by_id_only():
    item = {"quote": [{"id": 2790, "symbol": "EUR", "price": 1}, {"id": 2781, "price": 2}]}
    assert extract_usd_quote(item)["price"] == 2


def test_quote_missing():
    assert extract_usd_quote({}) == {}
    assert extract_usd_quote({"quote": None}) == {}


def test_quote_nested_by_id_key():
    item = {"quote": {"2781": {"id": 2781, "symbol": "USD", "price": 5}}}
    assert extract_usd_quote(item)["price"] == 5


def test_quote_unknown_type():
    assert extract_usd_quote({"quote": "garbage"}) == {}


@pytest.mark.parametrize("code,ok", [(0, True), ("0", True), (1006, False), ("1022", False), (None, False)])
def test_status_ok_int_or_string(code, ok):
    payload = {"status": {"error_code": code}} if code is not None else {"status": {"error_code": "x"}}
    assert status_ok(payload) is ok


def test_status_ok_missing_status_defaults_ok():
    assert status_ok({}) is True


def test_as_list_dict_keyed_by_id():
    assert [d["id"] for d in as_list({"1": {"id": 1}, "1027": {"id": 1027}})] == [1, 1027]


def test_as_list_symbol_arrays():
    assert len(as_list({"BTC": [{"id": 1}, {"id": 2}]})) == 2


def test_as_list_list_and_none():
    assert as_list([{"a": 1}, "x"]) == [{"a": 1}]
    assert as_list(None) == []


@pytest.mark.parametrize(
    "value,expected",
    [
        ("2018-01-07T23:59:00.000Z", datetime(2018, 1, 7, 23, 59, tzinfo=timezone.utc)),
        ("2018-01-07", datetime(2018, 1, 7, tzinfo=timezone.utc)),
        (1515369540, datetime(2018, 1, 7, 23, 59, tzinfo=timezone.utc)),
        (1515369540000, datetime(2018, 1, 7, 23, 59, tzinfo=timezone.utc)),
        ("1710028800", datetime(2024, 3, 10, tzinfo=timezone.utc)),
    ],
)
def test_parse_ts(value, expected):
    assert parse_ts(value) == expected


@pytest.mark.parametrize("value", [None, "", 0, "not a date", float("nan")])
def test_parse_ts_garbage(value):
    assert parse_ts(value) is None


def test_parse_date():
    assert str(parse_date("2013-04-28T00:00:00.000Z")) == "2013-04-28"


@pytest.mark.parametrize("v,exp", [("1.5", 1.5), (2, 2.0), (None, None), ("x", None), (float("inf"), None), (True, None)])
def test_fnum(v, exp):
    assert fnum(v) == exp


def test_inum_rounds_down():
    assert inum("12.9") == 12


def test_platform_helpers():
    item = {"platform": {"id": "1027", "name": "Ethereum"}}
    assert platform_id(item) == 1027 and platform_name(item) == "Ethereum"
    assert platform_id({"platform": None}) is None


def test_flatten_v1_listing():
    f = flatten_listing(V1_ITEM)
    assert f["cmc_id"] == 1 and f["is_mineable"] and f["price_usd"] == 16477.6 and f["platform_id"] is None
    assert f["date_added"].year == 2013


def test_flatten_v3_listing_tag_objects():
    f = flatten_listing(V3_ITEM)
    assert f["market_cap_usd"] == 3.6e11 and not f["is_mineable"]


def test_flatten_pre_2019_nulls():
    item = {**V1_ITEM, "num_market_pairs": None, "quote": {"USD": {"price": 1.0, "volume_24h": None, "market_cap": None}}}
    f = flatten_listing(item)
    assert f["num_market_pairs"] is None and f["volume_24h_usd"] is None and math.isclose(f["price_usd"], 1.0)
