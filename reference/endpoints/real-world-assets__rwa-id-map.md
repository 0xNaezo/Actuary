## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# RWA ID Map

`GET /v5/real-world-assets/map`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#rwa-id-map)

Returns a mapping of all Real-World Asset (RWA) assets to their unique `rwa_id`. Use this lightweight lookup to resolve the correct `rwa_id` (the stable identifier we recommend over symbols/tickers) before calling the heavier info, asset-list, market-pairs, or historical endpoints. No market data is returned here.

**Cache / Update frequency:** Every 30 seconds.  
**Plan credit use:** No credit is needed when querying this endpoint.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/map" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.map({
  query: { limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.real_world_assets.map(limit=10)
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

	result, err := cmc.RealWorldAssets.Map(context.Background(), &coinmarketcap.RealWorldAssetsMapParams{
		Limit: coinmarketcap.Int(10),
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
path: /v5/real-world-assets/map
operationId: getV5RealWorldAssetsMap
parameters:
  - name: asset_type
    in: query
    required: false
    schema:
      type: string
      enum:
        - stock
        - commodity
        - currency
        - government_security
        - etf
        - real_estate
    description: Optionally filter by asset type. One of `stock`, `commodity`, `currency`, `government_security`, `etf`, `real_estate`.
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Optionally pass a comma-separated list of RWA asset symbols / tickers to return IDs for. If passed, other filter options are ignored. Example: `NVDA,GOLD`."
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - rwa_id
        - rwa_rank
        - name
    description: "Optionally specify the field used to sort the list. Options: `rwa_id`, `rwa_rank`, `name`."
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: Optionally offset the start (1-based index) of the paginated list of items to return.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Optionally specify the number of results to return. Use this parameter and the "start" parameter to determine your own pagination size.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/RWA_ID_Map_-_Response_Model"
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
    RWA_ID_Map_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_ID_Map_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_ID_Map_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_assets:
          type: array
          description: Array of RWA asset map objects, sorted per the `sort` parameter.
          items:
            type: object
            properties:
              rwa_id:
                type: integer
                description: RWA asset ID; the stable identifier to use across the RWA family.
              name:
                type: string
                description: Asset display name.
              symbol:
                type: string
                description: Asset symbol / ticker.
              slug:
                type: string
                description: URL-friendly lowercase slug.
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
                description: RWA market-cap rank (1 = highest). RWA-specific ranking, distinct from `cmc_rank`.
              has_tokens:
                type: boolean
                description: "`true` if at least one token exists for this asset; `false` if there are no tokenized assets."
              first_historical_data:
                type:
                  - string
                  - "null"
                format: date-time
                description: ISO 8601 timestamp of the earliest price data CoinMarketCap holds for the underlying asset, for example 2009 for gold; `null` if none. The tokenized history in [/v5/real-world-assets/quotes/historical](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#quotes-historical-4) starts later, no earlier than January 1, 2020.
              last_historical_data:
                type:
                  - string
                  - "null"
                format: date-time
                description: ISO 8601 timestamp of the most recent historical data point available; `null` if none.
        total_size:
          type: integer
          description: Total number of matching records across all pages.
        has_more:
          type: boolean
          description: "`true` if more records exist beyond this page, else `false`."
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
