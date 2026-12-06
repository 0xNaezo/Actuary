# Actuary — one entry point for judges and for the data run.
#
#   make verify    no API key needed: receipts SHA-256 + secret scan + bundle invariants
#                  + offline pytest suite + web typecheck/tests
#   make dev       run the web app on the committed bundles (http://localhost:3000)
#   make probe     Day-0 preflight probes A-E (keyless probe always; keyed ones need .env)
#   make harvest   keyless harvest of the whole registry (no key, slow, resumable)
#   make ingest    keyed Startup backfill (needs CMC_PRO_API_KEY in .env), resumable
#   make analyze   warehouse -> statistics -> web/public/data/*.json -> docs/proof receipts

SHELL := /bin/bash
PIPE  := pipeline
VENV  := $(PIPE)/.venv
PY    := $(VENV)/bin/python
ACT   := $(PY) -m actuary.cli
BOOT  ?= 1000

.PHONY: help setup setup-web probe harvest ingest build analyze proofs export headline test verify verify-data web-check dev build-web all clean-warehouse

help:
	@sed -n '1,12p' Makefile

$(PY):
	@if command -v uv >/dev/null 2>&1; then \
	  uv venv -q $(VENV) && uv pip install -q --python $(PY) -e "$(PIPE)[dev]"; \
	else \
	  python3 -m venv $(VENV) && $(PY) -m pip install -q -e "$(PIPE)[dev]"; \
	fi

setup: $(PY)

web/node_modules:
	cd web && npm ci --no-audit --no-fund

setup-web: web/node_modules

probe: $(PY)
	$(ACT) probe

harvest: $(PY)
	$(ACT) harvest

ingest: $(PY)
	$(ACT) ingest

build: $(PY)
	$(ACT) build

export: $(PY)
	$(ACT) export --boot $(BOOT)

proofs: $(PY)
	$(ACT) proofs

# full analytics pass after a harvest or a backfill
analyze: build proofs export headline

headline: $(PY)
	$(ACT) headline

test: $(PY)
	cd $(PIPE) && .venv/bin/python -m pytest -q -p no:warnings

verify-data: $(PY)
	$(ACT) verify

web-check: web/node_modules
	cd web && npm run typecheck && npm run test

verify: verify-data test web-check
	@echo "make verify: OK"

dev: web/node_modules
	cd web && npm run dev

build-web: web/node_modules
	cd web && npm run build

all: analyze verify

clean-warehouse:
	rm -rf $(PIPE)/warehouse
