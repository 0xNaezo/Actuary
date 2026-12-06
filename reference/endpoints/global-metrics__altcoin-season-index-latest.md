## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Altcoin Season Index Latest

`GET /v1/altcoin-season-index/latest`

[Back to Global Metrics endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics#altcoin-season-index-latest)

Returns the latest Altcoin Season Index snapshot with yearly high/low statistics. Index scale 0-100; values above 75 suggest altcoin season, below 25 suggest Bitcoin season.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/altcoin-season-index/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 15 minutes.
**Plan credit use:** 1 API call credit per request.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/altcoin-season-index/latest" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/altcoin-season-index/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.globalMetrics.altcoinSeasonIndexLatest({});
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

result = cmc.global_metrics.altcoin_season_index_latest()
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

	result, err := cmc.GlobalMetrics.AltcoinSeasonIndexLatest(context.Background())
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
path: /v1/altcoin-season-index/latest
operationId: getV1AltcoinSeasonIndexLatest
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Altcoin_Season_Index_Latest_-_Response_Model"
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
    Altcoin_Season_Index_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Altcoin_Season_Index_Latest_-_Response_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Altcoin_Season_Index_Latest_-_Response_Object:
      type: object
      description: Altcoin Season Index latest snapshot.
      required:
        - altcoin_index
        - altcoin_marketcap
        - snapshot_time
      properties:
        altcoin_index:
          type: integer
          format: int32
          description: Altcoin Season Index (0-100). Values above 75 indicate altcoin season; below 25 indicate Bitcoin season.
        altcoin_marketcap:
          type: number
          description: Altcoin market capitalization (USD).
        snapshot_time:
          type: string
          description: Snapshot timestamp (ISO 8601).
        yearly_high:
          type: integer
          format: int32
          description: Highest index value in the past year.
        yearly_high_date:
          type: string
          description: Date of yearly high (ISO 8601 date).
        yearly_low:
          type: integer
          format: int32
          description: Lowest index value in the past year.
        yearly_low_date:
          type: string
          description: Date of yearly low (ISO 8601 date).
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
