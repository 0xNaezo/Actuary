## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# OHLCV Historical

`GET /v5/cryptocurrency/ohlcv/historical`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#ohlcv-historical)

Returns historical OHLCV (open, high, low, close, volume) candles for one cryptocurrency, together with the market cap and the times of the high and the low in each candle. Each candle is a compact row of 10 values instead of a nested object, so long histories stay small and load straight into charting and analysis tools.

Compared with the deprecated [/v2/cryptocurrency/ohlcv/historical](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated#ohlcv-historical-v2-deprecated), this endpoint:

- returns one cryptocurrency per request, by `id` or `slug`, in one currency set with `convert_id`.
- uses the interval names `15m`, `1h`, `4h`, `1d`, `1w` and `1M`. `1w` is a calendar week starting on Monday and `1M` is a calendar month.
- uses `time_start` and `count` when you send `time_start`, `time_end` and `count` together, instead of working out `count` from the time range.
- rejects parameters it does not support, such as `symbol`, `convert`, `time_period` and `skip_invalid`, with a `400` error instead of ignoring them.

**Candle rows**

`data` is an array of candles, oldest first. Each candle is an array of 10 values in this fixed order, so read the values by position:

| Index | Field | Type | Description |
| --- | --- | --- | --- |
| 0 | `openPrice` | number | Open price: the first price in the period. |
| 1 | `highPrice` | number | High price: the highest price in the period. |
| 2 | `lowPrice` | number | Low price: the lowest price in the period. |
| 3 | `closePrice` | number | Close price: the last price in the period. |
| 4 | `volume` | number | Trading volume in the period. |
| 5 | `marketcap` | number | Market cap at the close of the period. |
| 6 | `openTime` | string | Start of the period (ISO 8601, UTC). |
| 7 | `highTime` | string | Time of the high price (ISO 8601, UTC). |
| 8 | `lowTime` | string | Time of the low price (ISO 8601, UTC). |
| 9 | `closeTime` | string | End of the period (ISO 8601, UTC), for example `2025-01-02T23:59:59.999Z`. |

Prices, volume and market cap are in the currency set by `convert_id`. A value that is not available is returned as `null` in its position. Periods with no data, future periods and the period that is still open are left out, so a request with no data returns an empty `data` array.

**Time window**

`time_start` and `time_end` are inclusive, and both are rounded down to the start of their interval period in UTC. The window depends on which parameters you send:

- `time_start` and `time_end`: every period in the range, up to 10000 periods.
- `time_start` and `count`: `count` periods starting at `time_start`.
- `time_end` and `count`: `count` periods ending with the period that contains `time_end`.
- `time_start`, `time_end` and `count`: `count` periods starting at `time_start`. `time_end` must still be a valid timestamp, but it does not change the window.
- Neither `time_start` nor `time_end`: the `count` most recent completed periods.

`count` defaults to 10 when you do not send both `time_start` and `time_end`.

**Note:** Intraday = `15m`, `1h` and `4h` intervals, Daily = `1d`, `1w` and `1M` intervals

**Cache / Update frequency:** Each candle is returned once its period has closed.  
**Plan credit use:** 1 call credit per 100 candles returned (rounded up). A request that returns no candles costs 0 credits.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/cryptocurrency/ohlcv/historical" \
  --data-urlencode "id=1" \
  --data-urlencode "interval=1d" \
  --data-urlencode "count=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.ohlcvHistorical({
  query: { id: "1", interval: "1d", count: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.ohlcv_historical(id="1", interval="1d", count=10)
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

	result, err := cmc.Cryptocurrency.OhlcvHistorical(context.Background(), &coinmarketcap.CryptocurrencyOhlcvHistoricalParams{
		ID:       coinmarketcap.String("1"),
		Interval: coinmarketcap.GetV5CryptocurrencyOhlcvHistoricalParamsInterval("1d"),
		Count:    coinmarketcap.Int(10),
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
path: /v5/cryptocurrency/ohlcv/historical
operationId: getV5CryptocurrencyOhlcvHistorical
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "One CoinMarketCap cryptocurrency ID. Example: `1`. Send either `id` or `slug`."
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively, one cryptocurrency slug. Example: `bitcoin`. Send either `id` or `slug`."
  - name: interval
    in: query
    required: true
    schema:
      type: string
      enum:
        - 15m
        - 1h
        - 4h
        - 1d
        - 1w
        - 1M
    description: "Candle period. `15m`, `1h` and `4h` start on UTC quarter-hours, hours and 4-hour blocks, `1d` on UTC days, `1w` on Mondays at 00:00 UTC, and `1M` on the first day of each month at 00:00 UTC. Values are case-sensitive: `1M` is a month, and `1m` is not accepted."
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
    description: End of the window, inclusive, as a Unix timestamp or ISO 8601. When you also send `time_start` and `count`, it does not change the window.
  - name: count
    in: query
    required: false
    schema:
      type: integer
    description: Number of candle periods to return, from 1 to 10000. Defaults to 10 unless you send both `time_start` and `time_end`.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "One CoinMarketCap currency ID to return prices, volume and market cap in. Example: `2781` (USD). Defaults to USD. To get more currencies, make one request per currency."
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrency_OHLCV_Historical_v5_-_Response_Model"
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
    Cryptocurrency_OHLCV_Historical_v5_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          description: |-
            Candles, oldest first. Empty when the window has no data.

            Each candle is an array of 10 values. Read them by index:

            | Index | Value |
            |---|---|
            | 0 | Open price |
            | 1 | High price |
            | 2 | Low price |
            | 3 | Close price |
            | 4 | Volume |
            | 5 | Market cap |
            | 6 | Open time - start of the period (ISO 8601, UTC) |
            | 7 | High time - time of the high price |
            | 8 | Low time - time of the low price |
            | 9 | Close time - end of the period |
          items:
            $ref: "#/components/schemas/Cryptocurrency_OHLCV_Historical_v5_-_Candle"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_OHLCV_Historical_v5_-_Candle:
      type: array
      description: "One candle: 10 values in a fixed order. Read them by position."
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
