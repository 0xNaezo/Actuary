"""Proof receipts: trimming keeps provenance, the manifest detects tampering, the ledger never
carries the key, the secret scanner finds a leaked key."""

import json

from actuary import receipts


def _record(n=100):
    return {
        "request": {"method": "GET", "endpoint": "/v1/cryptocurrency/map", "params": {"limit": n}, "mode": "keyless"},
        "fetched_at": "2026-12-06T00:00:00Z",
        "response_sha256": "ab" * 32,
        "payload": {"status": {"timestamp": "2026-12-06T00:00:00Z", "error_code": 0, "credit_count": 1}, "data": [{"id": i} for i in range(n)]},
    }


def test_write_proof_trims_and_keeps_hash(tmp_path):
    p = receipts.write_proof(_record(100), "map.json", proof_dir=tmp_path, max_rows=10)
    doc = json.loads(p.read_text())
    assert doc["trimmed"] and doc["original_rows"] == 100 and len(doc["payload"]["data"]) == 10
    assert doc["original_response_sha256"] == "ab" * 32


def test_trim_dict_payloads():
    payload = {"data": {str(i): {"id": i} for i in range(30)}}
    out, trimmed, n = receipts._trim(payload, 5)
    assert trimmed and n == 30 and len(out["data"]) == 5
    q = {"data": {"quotes": list(range(30))}}
    out, trimmed, n = receipts._trim(q, 5)
    assert trimmed and out["data"]["quotes"] == [0, 1, 2, 3, 4]


def test_select_marks_trimmed(tmp_path):
    p = receipts.write_proof(_record(5), "sel.json", proof_dir=tmp_path, select=lambda pl: {**pl, "data": pl["data"][:2]})
    assert json.loads(p.read_text())["trimmed"] is True


def test_manifest_roundtrip_and_tamper(tmp_path):
    receipts.write_proof(_record(3), "a.json", proof_dir=tmp_path)
    receipts.write_proof(_record(4), "b.json", proof_dir=tmp_path)
    man = receipts.build_manifest(tmp_path)
    assert {f["file"] for f in man["files"]} == {"a.json", "b.json"}
    assert man["files"][0]["endpoint"] == "GET /v1/cryptocurrency/map"
    ok, problems = receipts.verify_manifest(tmp_path)
    assert ok and not problems
    (tmp_path / "a.json").write_text((tmp_path / "a.json").read_text().replace('"id": 0', '"id": 99'))
    ok, problems = receipts.verify_manifest(tmp_path)
    assert not ok and any("a.json" in p for p in problems)
    (tmp_path / "b.json").unlink()
    ok, problems = receipts.verify_manifest(tmp_path)
    assert any("missing b.json" in p for p in problems)


def test_aggregate_ledger():
    entries = [
        {"endpoint": "/v1/x", "mode": "keyed", "http_status": 200, "error_code": 0, "credit_count": 2, "timestamp": "2026-12-01"},
        {"endpoint": "/v1/x", "mode": "keyed", "http_status": 200, "error_code": "0", "credit_count": 3, "timestamp": "2026-12-02"},
        {"endpoint": "/v1/x", "mode": "keyless", "http_status": 429, "error_code": 1022, "credit_count": 0, "timestamp": "2026-12-03"},
    ]
    agg = receipts.aggregate_ledger(entries)
    assert agg["totals"] == {"calls": 3, "ok": 2, "credits": 5, "credits_keyed": 5, "errors": {"1022": 1}}
    keyed = [r for r in agg["endpoints"] if r["mode"] == "keyed"][0]
    assert keyed["first_ts"] == "2026-12-01" and keyed["last_ts"] == "2026-12-02"


def test_load_ledger_skips_garbage(tmp_path):
    p = tmp_path / "ledger.jsonl"
    p.write_text('{"endpoint": "/a"}\nnot json\n\n{"endpoint": "/b"}\n')
    assert [e["endpoint"] for e in receipts.load_ledger(p)] == ["/a", "/b"]
    assert receipts.load_ledger(tmp_path / "missing.jsonl") == []


def test_secret_scan(tmp_path):
    key = "0123abcd-dead-beef-0000-123456789abc"
    (tmp_path / "ok.json").write_text('{"a": 1}')
    (tmp_path / "example.md").write_text("CMC_PRO_API_KEY=your_key_here")
    assert receipts.scan_for_secrets([tmp_path], key) == []
    (tmp_path / "leak.json").write_text(json.dumps({"headers": {"X-CMC_PRO_API_KEY": key}}))
    hits = receipts.scan_for_secrets([tmp_path], key)
    assert any("leak.json" in h for h in hits)
