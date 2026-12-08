"""Receipts: committed raw CMC responses (docs/proof) + SHA-256 manifest + credit ledger.

Proof files never contain the API key (the client never stores request headers).
Large responses are trimmed to their first rows; the SHA-256 of the full original
response body is kept so the trimmed copy can be traced back to the cached original.
"""

from __future__ import annotations

import gzip
import hashlib
import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path
from typing import Any

from .config import PROOF_DIR, RAW_CACHE

MAX_ROWS = 60


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def _trim(payload: dict[str, Any], max_rows: int) -> tuple[dict[str, Any], bool, int | None]:
    data = payload.get("data")
    if isinstance(data, list) and len(data) > max_rows:
        return {**payload, "data": data[:max_rows]}, True, len(data)
    if isinstance(data, dict):
        quotes = data.get("quotes")
        if isinstance(quotes, list) and len(quotes) > max_rows:
            return {**payload, "data": {**data, "quotes": quotes[:max_rows]}}, True, len(quotes)
        if len(data) > max_rows and all(isinstance(v, dict) for v in data.values()):
            keys = list(data)[:max_rows]
            return {**payload, "data": {k: data[k] for k in keys}}, True, len(data)
    return payload, False, None


def write_proof(record: dict[str, Any], filename: str, proof_dir: Path = PROOF_DIR, max_rows: int = MAX_ROWS, select=None) -> Path:
    """Write one cached record as a proof file. `select` optionally filters payload rows."""
    payload = record["payload"]
    if select is not None:
        payload = select(payload)
    trimmed_payload, trimmed, original_rows = _trim(payload, max_rows)
    doc = {
        "request": record["request"],
        "fetched_at": record.get("fetched_at"),
        "original_response_sha256": record.get("response_sha256"),
        "trimmed": trimmed or select is not None,
        "original_rows": original_rows,
        "payload": trimmed_payload,
    }
    proof_dir.mkdir(parents=True, exist_ok=True)
    out = proof_dir / filename
    out.write_text(json.dumps(doc, indent=1, sort_keys=False, default=str) + "\n", encoding="utf-8")
    return out


def load_ledger(path: Path = RAW_CACHE / "ledger.jsonl") -> list[dict[str, Any]]:
    if not path.exists():
        return []
    out = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            try:
                out.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return out


def aggregate_ledger(entries: list[dict[str, Any]]) -> dict[str, Any]:
    by: dict[tuple[str, str], dict[str, Any]] = {}
    errors: dict[str, int] = defaultdict(int)
    for e in entries:
        k = (e["endpoint"], e.get("mode", "?"))
        row = by.setdefault(
            k,
            {"endpoint": k[0], "mode": k[1], "calls": 0, "ok": 0, "credits": 0, "errors": defaultdict(int), "first_ts": None, "last_ts": None},
        )
        row["calls"] += 1
        code = str(e.get("error_code", "0"))
        if e.get("http_status") == 200 and code == "0":
            row["ok"] += 1
            row["credits"] += int(e.get("credit_count") or 0)
        else:
            row["errors"][code] += 1
            errors[code] += 1
        ts = e.get("timestamp")
        if ts:
            row["first_ts"] = min(row["first_ts"] or ts, ts)
            row["last_ts"] = max(row["last_ts"] or ts, ts)
    rows = []
    for row in sorted(by.values(), key=lambda r: (r["mode"], r["endpoint"])):
        row["errors"] = dict(row["errors"])
        rows.append(row)
    return {
        "totals": {
            "calls": sum(r["calls"] for r in rows),
            "ok": sum(r["ok"] for r in rows),
            "credits": sum(r["credits"] for r in rows),
            "credits_keyed": sum(r["credits"] for r in rows if r["mode"] == "keyed"),
            "errors": dict(errors),
        },
        "endpoints": rows,
    }


def write_credit_ledger(proof_dir: Path = PROOF_DIR, ledger_path: Path = RAW_CACHE / "ledger.jsonl") -> Path:
    agg = aggregate_ledger(load_ledger(ledger_path))
    out = proof_dir / "credit_ledger.json"
    proof_dir.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(agg, indent=1) + "\n", encoding="utf-8")
    return out


def build_manifest(proof_dir: Path = PROOF_DIR) -> dict[str, Any]:
    files = []
    for p in sorted(proof_dir.glob("*.json")):
        if p.name == "manifest.json":
            continue
        entry: dict[str, Any] = {"file": p.name, "sha256": sha256_file(p), "bytes": p.stat().st_size}
        try:
            doc = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            doc = {}
        req = doc.get("request") if isinstance(doc, dict) else None
        if isinstance(req, dict):
            status = (doc.get("payload") or {}).get("status") or {}
            entry.update(
                endpoint=f'{req.get("method", "GET")} {req.get("endpoint")}',
                params=req.get("params"),
                mode=req.get("mode"),
                status_timestamp=status.get("timestamp"),
                credit_count=status.get("credit_count"),
                original_response_sha256=doc.get("original_response_sha256"),
            )
        files.append(entry)
    manifest = {"algorithm": "sha256", "files": files}
    (proof_dir / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    lines = [f'{f["sha256"]}  {f["file"]}' for f in files]
    (proof_dir / "manifest.sha256").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return manifest


def verify_manifest(proof_dir: Path = PROOF_DIR) -> tuple[bool, list[str]]:
    """Every receipt on disk is listed, every listed receipt is on disk with its hash, and
    manifest.sha256 agrees with manifest.json. An empty manifest is a failure, not a pass."""
    mpath = proof_dir / "manifest.json"
    if not mpath.exists():
        return False, ["manifest.json missing"]
    try:
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return False, [f"manifest.json is not valid JSON: {exc}"]
    files = manifest.get("files") if isinstance(manifest, dict) else None
    if not files:
        return False, ["manifest.json lists no receipts"]
    problems = []
    listed = {f["file"]: f["sha256"] for f in files}
    on_disk = {p.name for p in proof_dir.glob("*.json") if p.name != "manifest.json"}
    for name in sorted(on_disk - set(listed)):
        problems.append(f"unlisted receipt {name}")
    for name, digest in listed.items():
        p = proof_dir / name
        if not p.exists():
            problems.append(f"missing {name}")
        elif sha256_file(p) != digest:
            problems.append(f"sha256 mismatch {name}")
    spath = proof_dir / "manifest.sha256"
    if not spath.exists():
        problems.append("manifest.sha256 missing")
    else:
        pairs = {}
        for line in spath.read_text(encoding="utf-8").splitlines():
            if line.strip():
                digest, _, name = line.partition("  ")
                pairs[name.strip()] = digest.strip()
        if pairs != listed:
            problems.append("manifest.sha256 does not match manifest.json")
    return not problems, problems


# A CMC key is a UUID. Match one written next to the variable or header name, in any quoting.
_KEY_NEAR_NAME = re.compile(
    r"(?:X-)?CMC_PRO_API_KEY[\"']?\s*[:=]\s*[\"']?([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
)
_SKIP_DIRS = {".git", "node_modules", ".venv", ".next", "raw_cache", "__pycache__", ".pytest_cache", "warehouse"}


def repo_files(root: Path) -> list[Path]:
    """Files git tracks or would add (git ls-files), else every file outside build and cache folders."""
    try:
        out = subprocess.run(
            ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
            cwd=root, capture_output=True, check=True, timeout=60,
        ).stdout.decode("utf-8", errors="replace")
        return [root / f for f in out.split("\0") if f]
    except (OSError, subprocess.SubprocessError):
        return [p for p in root.rglob("*") if p.is_file() and not (set(p.relative_to(root).parts) & _SKIP_DIRS)]


def scan_for_secrets(paths: list[Path], key: str | None) -> list[str]:
    """Defense in depth: no file that would be committed may contain the API key. With a key in
    .env its literal value is searched for; with or without it, a UUID written next to
    CMC_PRO_API_KEY / X-CMC_PRO_API_KEY is flagged."""
    hits = []
    for root in paths:
        files = repo_files(root) if root.is_dir() and (root / ".git").exists() else (
            [p for p in root.rglob("*") if p.is_file() and not (set(p.parts) & _SKIP_DIRS)] if root.is_dir() else [root]
        )
        for p in files:
            if not p.is_file() or p.name == ".env" or p.stat().st_size > 50_000_000:
                continue
            try:
                text = p.read_bytes().decode("utf-8")
            except UnicodeDecodeError:
                continue  # binary
            if _KEY_NEAR_NAME.search(text) or (key and key in text):
                hits.append(str(p))
    return hits


def read_gz(p: Path) -> dict[str, Any]:
    with gzip.open(p, "rt", encoding="utf-8") as fh:
        return json.load(fh)
