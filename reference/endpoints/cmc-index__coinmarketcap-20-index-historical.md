## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# CoinMarketCap 20 Index Historical

`GET /v3/index/cmc20-historical`

[Back to CMC Index endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-index.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-index#coinmarketcap-20-index-historical)

Returns an interval of historic CoinMarketCap 20 Index values based on the interval parameter.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v3/index/cmc20-historical`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 5 minutes.     
**Plan credit use:** 1 API call credit per request no matter query size.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v3/index/cmc20-historical" \
  --data-urlencode "count=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v3/index/cmc20-historical` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cmcIndex.indexCMC20Historical({
  query: { count: "10" },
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

result = cmc.cmc_index.index_cmc20_historical(count="10")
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

	result, err := cmc.CmcIndex.IndexCMC20Historical(context.Background(), &coinmarketcap.CmcIndexIndexCMC20HistoricalParams{
		Count: coinmarketcap.String("10"),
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
path: /v3/index/cmc20-historical
operationId: getV3IndexCMC20Historical
parameters:
  - name: time_start
    in: query
    required: false
    schema:
      type: string
    description: Timestamp (Unix or ISO 8601) to start returning CoinMarketCap 20 Index data for. Optional, if not passed, we'll return quotes calculated in reverse from "time_end".
  - name: time_end
    in: query
    required: false
    schema:
      type: string
    description: Timestamp (Unix or ISO 8601) to stop returning CoinMarketCap 20 Index data for (inclusive). Optional, if not passed, we'll default to the current time. If no "time_start" is passed, we return quotes in reverse order starting from this time.
  - name: count
    in: query
    required: false
    schema:
      type: string
    description: The number of interval periods to return results for. Optional, required if both "time_start" and "time_end" aren't supplied. The default is 5 items. If "time_start" and "time_end" are supplied, the query limit is 10 and the count starts from "time_start".
  - name: interval
    in: query
    required: false
    schema:
      type: string
    description: Optionally adjust the interval of data returned.Valid values:"5m","15m","daily".
responses:
  "200":
    description: Succeeded response
    content:
      application/json:
        $ref: "#/components/schemas/ApiResponseOfCMC20IndexHistoricalResponseDTO"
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
    ApiResponseOfCMC20IndexHistoricalResponseDTO:
      type: object
      properties:
        data:
          $ref: "#/components/schemas/CMC20IndexHistoricalDpsDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    CMC20IndexHistoricalDpsDTO:
      type: array
      items:
        $ref: "#/components/schemas/CMC20IndexHistoricalDTO"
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
    CMC20IndexHistoricalDTO:
      type: object
      properties:
        constituents:
          type: array
          description: Array detailing the list of constituents and their weightage.
          items:
            $ref: "#/components/schemas/CMC20IndexDetailDTO"
        update_time:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the time this record was updated.
        value:
          type: number
          format: bigdecimal
          description: Value of CoinMarketCap 20 Index.
    CMC20IndexDetailDTO:
      type: object
      properties:
        id:
          type: integer
          format: int32
          description: The unique CoinMarketCap ID for this cryptocurrency.
        name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for this cryptocurrency.
        url:
          type: string
          description: The URL of the detail page on CoinMarketCap for this cryptocurrency.
        weight:
          type: number
          format: bigdecimal
          description: The relative proportion of this constituent within the index expressed as a percentage.
        priceUsd:
          type: number
          format: bigdecimal
          description: The price of this cryptocurrency in USD.
        units:
          type: number
          format: bigdecimal
          description: The units of this cryptocurrency.
```
