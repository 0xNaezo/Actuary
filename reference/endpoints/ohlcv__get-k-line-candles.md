## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get K-line candles

`GET /v1/k-line/candles`

[Back to OHLCV endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/ohlcv.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/ohlcv#get-k-line-candles)

Get K-line candle (OHLCV) data for a token.

Response Format: Each candle is an array with 7 elements:
- **[0]** open: Opening price
- **[1]** high: Highest price
- **[2]** low: Lowest price
- **[3]** close: Closing price
- **[4]** volume: Trading volume
- **[5]** timestamp: UNIX timestamp (seconds)
- **[6]** traders: Number of unique traders

Example: ``[[1.23, 1.45, 1.20, 1.40, 50000, 1705363200, 128], ...]``

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/k-line/candles`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/k-line/candles" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "address=0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640" \
  --data-urlencode "interval=1h" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/k-line/candles` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.ohlcv.klineCandles({
  query: {
    platform: "ethereum",
    address: "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640",
    interval: "1h",
    limit: 10,
  },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])
# No API key? This endpoint also works with
# CoinMarketCap(environment="public")

result = cmc.ohlcv.kline_candles(
    platform="ethereum",
    address="0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640",
    interval="1h",
    limit=10,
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
	// No API key? This endpoint also works with
	// coinmarketcap.New(coinmarketcap.WithEnvironment(coinmarketcap.EnvironmentPublic))
	cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
	if err != nil {
		log.Fatal(err)
	}

	result, err := cmc.Ohlcv.KlineCandles(context.Background(), &coinmarketcap.OhlcvKlineCandlesParams{
		Platform: coinmarketcap.String("ethereum"),
		Address:  coinmarketcap.String("0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640"),
		Interval: coinmarketcap.String("1h"),
		Limit:    coinmarketcap.Ptr[int32](10),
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
path: /v1/k-line/candles
operationId: getKlineCandles
parameters:
  - name: platform
    in: query
    required: false
    schema:
      type: string
    description: Platform name or id
  - name: address
    in: query
    required: false
    schema:
      type: string
    description: Token or pool address
  - name: interval
    in: query
    required: false
    schema:
      type: string
    description: "Kline interval: 1s/5s/30s/1min/3min/5min/15min/30min/1h/2h/4h/6h/8h/12h/1d/3d/1w/1m"
  - name: from
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: Start timestamp (UNIX epoch)
  - name: to
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: End timestamp (UNIX epoch)
  - name: unit
    in: query
    required: false
    schema:
      type: string
    description: "Kline unit: usd, native, quote"
  - name: limit
    in: query
    required: false
    schema:
      type: integer
      format: int32
    description: Number of candles to load
  - name: pm
    in: query
    required: false
    schema:
      type: string
    description: "Kline type: p (price), m (marketcap)"
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_K_Line_Candles_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_K_Line_Candles_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            type: array
            items:
              type:
                - number
                - "null"
        status:
          $ref: "#/components/schemas/API_Status_Object"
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
