## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Historical

`GET /v5/real-world-assets/quotes/historical`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#quotes-historical-4)

Returns a time series of tokenized aggregate values for one or more Real-World Asset (RWA) assets: the average tokenized price, tokenized market cap and 24h tokenized volume, with one data point per interval period. For the current values, use [/v5/real-world-assets/quotes/latest](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#quotes-latest-5). For the history of one underlying token, call [/v3/cryptocurrency/quotes/historical](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#quotes-historical) with the token's `crypto_id`.

At least one of `rwa_id`, `rwa_slug`, or `symbol` is required, and only one identifier type may be used per request. Assets are returned in the order requested. Each asset's `quotes` array is flat: one entry per data point per convert currency, tagged with `convert_id` and `convert_symbol`, oldest first and grouped by currency in the order requested. An asset with `has_tokens: false` returns an empty `quotes` array.

**Time window**

`time_start` and `time_end` are inclusive, and both are rounded down to the start of their interval period. The window depends on which parameters you send:

- Neither `time_start` nor `time_end`: the `count` most recent periods.
- `time_end` only: `count` periods ending with the period that contains `time_end`.
- `time_start` only: `count` periods starting at `time_start`.
- `time_start` and `time_end`: every period in the range. If you also send `count`, the first `count` periods from `time_start`.

`count` defaults to 10 unless you send both `time_start` and `time_end`. It counts interval periods, not data points: a period with no data is skipped, so fewer data points can come back.

**Data points**

Each data point is the first value recorded in its period, stamped at the start of the period. Daily and longer periods start at 00:00 UTC for commodities, and at midnight New York time (04:00 or 05:00 UTC) for stocks and ETFs. `weekly` periods start on Monday and `monthly` periods on the 1st.

**Limits**

- History starts no earlier than January 1, 2020. A range that starts earlier returns data from the first available data point, with no notice.
- One request returns at most 10,000 data points, counted as the number of assets times the number of periods in the range. A larger request returns `400`.
- `hourly` and `1h` to `12h` reach back at most 100 days, and `5m` to `45m` at most 10 days. Lower plans reach back less, as listed below. A request beyond your plan's window returns `403` with error code `1014`.
- Up to 3 `convert` or `convert_id` values per request.

How far back you can go depends on your plan and the interval.

**Note:** Hourly = `hourly` and `1h` to `12h` intervals, Daily = `daily`, `weekly`, `monthly`, `yearly` and `1d` to `365d` intervals. The `5m` to `45m` intervals are available on Enterprise only.

**Cache / Update frequency:** Every 5 minutes.  
**Plan credit use:** 1 call credit per 100 data points returned (rounded up), counted across all requested assets, plus 1 credit per `convert`/`convert_id` beyond the first. A request that returns no data points costs 0 credits.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/quotes/historical" \
  --data-urlencode "rwa_id=1" \
  --data-urlencode "count=10" \
  --data-urlencode "interval=daily" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.quotesHistorical({
  query: { rwa_id: "1", count: 10, interval: "daily" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.real_world_assets.quotes_historical(
    rwa_id="1",
    count=10,
    interval="daily",
)
print(result)
```

Go, with the official SDK [`github.com/OpenCMC/coinmarketcap-api-go/v5`](https://pkg.go.dev/github.com/OpenCMC/coinmarketcap-api-go/v5) (`go get github.com/OpenCMC/coinmarketcap-api-go/v5`):

```go
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"

	"github.com/OpenCMC/coinmarketcap-api-go/v5"
)

func main() {
	cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
	if err != nil {
		log.Fatal(err)
	}

	result, err := cmc.RealWorldAssets.QuotesHistorical(context.Background(), &coinmarketcap.RealWorldAssetsQuotesHistoricalParams{
		RwaID:    coinmarketcap.String("1"),
		Count:    coinmarketcap.Int(10),
		Interval: coinmarketcap.Ptr(coinmarketcap.GetV5RealWorldAssetsQuotesHistoricalParamsInterval("daily")),
	})
	if err != nil {
		log.Fatal(err)
	}

	out, _ := json.MarshalIndent(result, "", "  ")
	fmt.Println(string(out))
}
```

#### API Summary

```yaml
method: GET
path: /v5/real-world-assets/quotes/historical
operationId: getV5RealWorldAssetsQuotesHistorical
parameters:
  - name: rwa_id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated RWA asset IDs. Example: `1,2`. Only one identifier type (`rwa_id`, `rwa_slug`, or `symbol`) may be used per request."
  - name: rwa_slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass RWA asset slugs. Example: `nvidia,gold`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass RWA asset symbols / tickers. Example: `NVDA,GOLD`."
  - name: time_start
    in: query
    required: false
    schema:
      type: string
    description: Start of the window, inclusive, as a Unix timestamp or ISO 8601. Rounded down to the start of its interval period. See the time window rules above.
  - name: time_end
    in: query
    required: false
    schema:
      type: string
    description: End of the window, inclusive, as a Unix timestamp or ISO 8601. Rounded down to the start of its interval period. See the time window rules above.
  - name: count
    in: query
    required: false
    schema:
      type: integer
    description: Number of interval periods to return, from 1 to 10000. Defaults to 10 unless you send both `time_start` and `time_end`.
  - name: interval
    in: query
    required: false
    schema:
      type: string
      enum:
        - hourly
        - daily
        - weekly
        - monthly
        - yearly
        - 5m
        - 10m
        - 15m
        - 30m
        - 45m
        - 1h
        - 2h
        - 3h
        - 4h
        - 6h
        - 12h
        - 1d
        - 2d
        - 3d
        - 7d
        - 14d
        - 15d
        - 30d
        - 60d
        - 90d
        - 365d
    description: Interval between data points. Calendar intervals (`hourly`, `daily`, `weekly`, `monthly`, `yearly`) return the first value in each calendar period. Relative intervals return the first value every N minutes (`5m` to `45m`), hours (`1h` to `12h`) or days (`1d` to `365d`). Sub-daily intervals have lookback limits, listed above.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Calculate the tokenized values in up to 3 fiat or cryptocurrency currencies, as a comma-separated list of symbols. Each currency beyond the first costs 1 more call credit and returns its own set of `quotes` entries, tagged with `convert_id` and `convert_symbol`. This parameter cannot be used when `convert_id` is used.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Calculate the tokenized values by CoinMarketCap ID instead of symbol, up to 3 IDs. This option is identical to `convert` outside of ID format. Ex: convert_id=2781 would replace convert=USD in your query. This parameter cannot be used when `convert` is used."
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: string
    description: Pass `true` to relax request validation rules. When requesting records on multiple RWA assets an error is returned if no match is found for one or more requested assets. If set to `true`, invalid lookups will be skipped allowing valid assets to still be returned. Skipped identifiers are listed in `status.notice`. If no identifier is valid, the request fails with `400`.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/RWA_Quotes_Historical_-_Response_Model"
  errors:
    - 400
    - 401
    - 403
    - 429
    - 500
```

## Components

```yaml
components:
  schemas:
    RWA_Quotes_Historical_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Quotes_Historical_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Quotes_Historical_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_assets:
          type: array
          description: One object per requested RWA asset, in the order requested.
          items:
            type: object
            properties:
              name:
                type: string
                description: Asset display name.
              symbol:
                type: string
                description: Asset symbol / ticker.
              slug:
                type: string
                description: URL-friendly lowercase slug.
              quotes:
                type: array
                description: "The time series: one entry per data point per convert currency, oldest first and grouped by currency in the order requested. Empty when the asset has no tokens or no data in the window."
                items:
                  type: object
                  properties:
                    timestamp:
                      type: string
                      format: date-time
                      description: Start of the interval period the data point belongs to (ISO 8601, UTC).
                    convert_id:
                      type: integer
                      description: CoinMarketCap ID of the convert currency (`2781` for USD).
                    convert_symbol:
                      type: string
                      description: Symbol of the convert currency.
                    average_tokenized_price:
                      type: number
                      description: Aggregate price across the underlying tokens, in the convert currency.
                    tokenized_market_cap:
                      type: number
                      description: Aggregate tokenized market cap, in the convert currency.
                    tokenized_volume_24h:
                      type: number
                      description: Aggregate trailing 24h tokenized volume, in the convert currency.
              rwa_id:
                type: integer
                description: RWA asset ID; the stable identifier to use across the RWA family.
              asset_type:
                type: string
                description: Asset type. One of `stock`, `commodity`, `currency`, `government_security`, `etf`, `real_estate`.
                enum:
                  - stock
                  - commodity
                  - currency
                  - government_security
                  - etf
                  - real_estate
              rwa_rank:
                type: integer
                description: Current RWA market-cap rank (1 = highest), not the rank at each data point. RWA-specific ranking, distinct from `cmc_rank`.
              has_tokens:
                type: boolean
                description: "`true` if at least one token exists for this asset; `false` if there are no tokenized assets, in which case `quotes` is empty."
    API_Status_Object:
      type: object
      description: Standardized status object for API calls.
      required:
        - timestamp
        - error_code
        - error_message
        - elapsed
        - credit_count
      properties:
        timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Current timestamp (ISO 8601) on the server.
        error_code:
          type:
            - integer
            - string
          description: An internal error code for the current error. If a unique platform error code is not available the HTTP status code is returned. `0` is returned if there is no error. Some endpoints return this code as a string, for example `"0"`.
        error_message:
          type:
            - string
            - "null"
          description: An error message to go along with the error code.
        elapsed:
          type: integer
          description: Number of milliseconds taken to generate this response.
        credit_count:
          type: integer
          description: Number of API call credits that were used for this call.
        notice:
          type:
            - string
            - "null"
          description: Optional notice about API key information.
        total_count:
          type: integer
          description: Total number of results available for this request. Only returned by some list endpoints.
```
