"""Central configuration: paths, dates, constants. Everything deterministic lives here."""

from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import date
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = PIPELINE_DIR.parent
RAW_CACHE = Path(os.environ.get("ACTUARY_RAW_CACHE", REPO_ROOT / "raw_cache"))
WAREHOUSE = Path(os.environ.get("ACTUARY_WAREHOUSE", PIPELINE_DIR / "warehouse"))
CURATED = PIPELINE_DIR / "curated"
PROOF_DIR = REPO_ROOT / "docs" / "proof"
WEB_DATA = REPO_ROOT / "web" / "public" / "data"

RANDOM_SEED = 42

BASE_URL = "https://pro-api.coinmarketcap.com"
KEYLESS_PREFIX = "/public-api"

# First day of CoinMarketCap history.
HISTORY_START = date(2013, 4, 28)
# Dataset freeze date (right-censoring point). Overridable for re-runs.
FREEZE_DATE = date.fromisoformat(os.environ.get("ACTUARY_FREEZE_DATE", "2026-12-06"))

# Weekly Top-1000 snapshots and monthly extended snapshots.
WEEKLY_LIMIT = int(os.environ.get("ACTUARY_WEEKLY_LIMIT", "1000"))
MONTHLY_LIMIT = int(os.environ.get("ACTUARY_MONTHLY_LIMIT", "5000"))
SNAPSHOT_AUX = "platform,tags,date_added,circulating_supply,total_supply,max_supply,cmc_rank,num_market_pairs"

# Death-definition parameters (methodology section 3.1).
RANK_EXIT_CONFIRM_WEEKS = 52
ECON_DRAWDOWN = 0.95
ECON_RECOVERY_MULT = 2.0
ECON_CONFIRM_WEEKS = 52
ENTRY_PERSISTENCE_WEEKS = 2

# Birth regime thresholds on the cycle ratio c(t).
EUPHORIA_C = 0.90
WINTER_C = 0.50

DEATH_DEFS = ("hard", "rank", "economic")
SCOPES = ("top100", "top500", "all")


@dataclass(frozen=True)
class ApiSettings:
    api_key: str | None
    keyless: bool
    max_rpm: int
    concurrency: int


def load_api_settings(force_keyless: bool = False) -> ApiSettings:
    """Read the key from the environment / .env. Keyless when no key is configured."""
    try:  # optional dependency, but listed in pyproject
        from dotenv import load_dotenv

        load_dotenv(REPO_ROOT / ".env")
    except Exception:  # pragma: no cover
        pass
    key = os.environ.get("CMC_PRO_API_KEY") or None
    if key in ("your_key_here", ""):
        key = None
    keyless = force_keyless or key is None
    if keyless:
        # The anonymous pool is per-IP and small: go slow and serial.
        return ApiSettings(api_key=None, keyless=True, max_rpm=int(os.environ.get("ACTUARY_KEYLESS_RPM", "3")), concurrency=1)
    return ApiSettings(api_key=key, keyless=False, max_rpm=int(os.environ.get("ACTUARY_RPM", "180")), concurrency=6)
