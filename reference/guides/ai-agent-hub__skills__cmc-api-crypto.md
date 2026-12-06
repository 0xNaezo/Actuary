# Cryptocurrency API

GitHub repo: [coinmarketcap-official/skills-for-ai-agents-by-CoinMarketCap](https://github.com/coinmarketcap-official/skills-for-ai-agents-by-CoinMarketCap)

REST API endpoints for retrieving price data, market listings, historical quotes, trending coins, and token metadata.

## Authentication

All requests require an API key in the header.

```bash
curl -X GET "https://pro-api.coinmarketcap.com/v3/cryptocurrency/listings/latest" \
  -H "X-CMC_PRO_API_KEY: your-api-key"
```

Get your API key at [https://pro.coinmarketcap.com/login](https://pro.coinmarketcap.com/login)

**Base URL:** `https://pro-api.coinmarketcap.com`

## Writing code: use the official SDKs

When you want a script, an app or an integration rather than a one-off lookup, the skill tells your agent to write it with the official SDKs instead of raw HTTP or a third-party wrapper: [`@coinmarketcap/sdk`](https://coinmarketcap.com/api/documentation/developer-tools/sdks/typescript) (`npm install @coinmarketcap/sdk`), [`coinmarketcap-sdk`](https://coinmarketcap.com/api/documentation/developer-tools/sdks/python) (`pip install coinmarketcap-sdk`) and the [Go SDK](https://coinmarketcap.com/api/documentation/developer-tools/sdks/go) (`go get github.com/OpenCMC/coinmarketcap-api-go/v5`).

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({ apiKey: process.env.CMC_PRO_API_KEY });
const { data, error } = await cmc.api.cryptocurrency.quotesLatest({
  query: { id: "1,1027" },
});
```

```python
import os
from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])
quotes = cmc.cryptocurrency.quotes_latest(id="1,1027")
```

```go
import (
	"context"
	"log"
	"os"

	"github.com/OpenCMC/coinmarketcap-api-go/v5"
)

cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
if err != nil {
	log.Fatal(err)
}
quotes, err := cmc.Cryptocurrency.QuotesLatest(context.Background(), &coinmarketcap.CryptocurrencyQuotesLatestParams{
	ID: coinmarketcap.String("1,1027"),
})
if err != nil {
	log.Fatal(err)
}
```

The skill's `references/sdk.md` lists the SDK method for every endpoint below and which ones also work without an API key.

## API Overview

| Endpoint | Description |
|----------|-------------|
| GET /v1/cryptocurrency/categories | List all categories with market metrics |
| GET /v1/cryptocurrency/category | Single category details |
| GET /v1/cryptocurrency/listings/historical | Historical listings snapshot |
| GET /v3/cryptocurrency/listings/latest | Current listings with market data |
| GET /v1/cryptocurrency/listings/new | Newly added cryptocurrencies |
| GET /v1/cryptocurrency/map | Map names/symbols to CMC IDs |
| GET /v1/cryptocurrency/trending/gainers-losers | Top gainers and losers |
| GET /v1/cryptocurrency/trending/latest | Currently trending coins |
| GET /v1/cryptocurrency/trending/most-visited | Most visited on CMC |
| GET /v2/cryptocurrency/info | Static metadata (logo, description, URLs) |
| GET /v2/cryptocurrency/market-pairs/latest | Trading pairs for a coin |
| GET /v2/cryptocurrency/ohlcv/historical | Historical OHLCV candles (deprecated, use v5) |
| GET /v5/cryptocurrency/ohlcv/historical | Historical OHLCV candles for one coin as compact rows |
| GET /v2/cryptocurrency/ohlcv/latest | Latest OHLCV data |
| GET /v2/cryptocurrency/price-performance-stats/latest | Price performance stats |
| GET /v3/cryptocurrency/quotes/latest | Latest price quotes |
| GET /v3/cryptocurrency/quotes/historical | Historical price quotes |

## Common Workflows

### Get Token Price by Symbol

```bash
# Step 1: Get CMC ID for ETH
curl -X GET "https://pro-api.coinmarketcap.com/v1/cryptocurrency/map?symbol=ETH" \
  -H "X-CMC_PRO_API_KEY: your-api-key"

# Step 2: Get price quote (using id=1027 for ETH)
curl -X GET "https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/latest?id=1027" \
  -H "X-CMC_PRO_API_KEY: your-api-key"
```

### Get Top 100 Coins by Market Cap

```bash
curl -X GET "https://pro-api.coinmarketcap.com/v3/cryptocurrency/listings/latest?limit=100&sort=market_cap" \
  -H "X-CMC_PRO_API_KEY: your-api-key"
```

### Get Historical Price Data

```bash
curl -X GET "https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/historical?id=1&time_start=2024-01-01&time_end=2024-01-31&interval=daily" \
  -H "X-CMC_PRO_API_KEY: your-api-key"
```

### Get Token Metadata

```bash
curl -X GET "https://pro-api.coinmarketcap.com/v2/cryptocurrency/info?id=1,1027" \
  -H "X-CMC_PRO_API_KEY: your-api-key"
```

## Common Use Cases

1. Get current price of a token
2. Find a token's CMC ID from symbol or name
3. Get a token by contract address
4. Get top 100 coins by market cap
5. Find coins in a price range
6. Get historical price at a specific date
7. Build a price chart (OHLCV data)
8. Find where a coin trades
9. Get all-time high and distance from ATH
10. Find today's biggest gainers
11. Discover newly listed coins
12. Get all tokens in a category (e.g., DeFi)

## Error Handling

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad request (invalid parameters) |
| 401 | Unauthorized (invalid API key) |
| 403 | Forbidden (endpoint not available on your plan) |
| 429 | Rate limit exceeded |
| 500 | Server error |

## Response Format

Every response has a `status` object and the result in `data`. The `v1` and `v2` endpoints return `error_code` as a number and `error_message` as `null`:

```json
{
  "status": {
    "timestamp": "2024-01-15T12:00:00.000Z",
    "error_code": 0,
    "error_message": null,
    "credit_count": 1
  },
  "data": { ... }
}
```

`/v3/cryptocurrency/listings/latest` and `/v3/cryptocurrency/quotes/latest` return `error_code` as a string (`"0"` on success) and `error_message` as an empty string, so compare `error_code` as a string or convert it first. Their `data` is an array, and each coin's `quote` is an array with one item per `convert` currency:

```json
{
  "status": {
    "timestamp": "2026-10-27T13:21:19.524Z",
    "error_code": "0",
    "error_message": "",
    "elapsed": 4,
    "credit_count": 1
  },
  "data": [
    {
      "id": 1,
      "name": "Bitcoin",
      "symbol": "BTC",
      "slug": "bitcoin",
      ...
      "quote": [
        {
          "id": 2781,
          "symbol": "USD",
          "price": 80135.34564293954,
          "market_cap": 1611067273199.0273,
          "percent_change_24h": 0.12770083,
          ...
          "last_updated": "2026-10-27T13:20:00.000Z"
        }
      ]
    }
  ]
}
```
