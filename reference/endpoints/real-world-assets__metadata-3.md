## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Metadata

`GET /v5/real-world-assets/info`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#metadata-3)

Returns static metadata for one or more Real-World Asset (RWA) assets: nominal/company fields plus an About block (description, logo, website). Mirrors `/v2/cryptocurrency/info`. No market data is returned here — use `/v5/real-world-assets/assets/list` for tokenized quotes. At least one of `rwa_id`, `rwa_slug`, or `symbol` is required, and only one identifier type may be used per request.

**Cache / Update frequency:** Every 30 seconds.  
**Plan credit use:** 1 call credit per 250 RWA assets returned (rounded up).

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/info" \
  --data-urlencode "rwa_id=1,2" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.info({
  query: { rwa_id: "1,2" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.real_world_assets.info(rwa_id="1,2")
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

	result, err := cmc.RealWorldAssets.Info(context.Background(), &coinmarketcap.RealWorldAssetsInfoParams{
		RwaID: coinmarketcap.String("1,2"),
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
path: /v5/real-world-assets/info
operationId: getV5RealWorldAssetsInfo
parameters:
  - name: rwa_id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated RWA asset IDs. Example: `1,2`. At least one of `rwa_id`, `rwa_slug`, or `symbol` is required."
  - name: rwa_slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass RWA asset slugs. Example: `gold,nvidia`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass RWA asset symbols / tickers. Example: `NVDA,GOLD`."
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: string
    description: Pass `true` to relax request validation rules. When requesting records on multiple RWA assets an error is returned if no match is found for one or more requested assets. If set to `true`, invalid lookups will be skipped allowing valid assets to still be returned.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/RWA_Info_-_Response_Model"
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
    RWA_Info_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Info_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Info_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_assets:
          type: array
          description: Array of static-metadata objects, one per requested RWA asset.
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
              website:
                type:
                  - string
                  - "null"
                description: Company website. `null` for non-equity types (`commodity` / `currency` / `government_security` / `real_estate`).
              employees:
                type:
                  - integer
                  - "null"
                description: Employee count. `null` for non-equity types (unknown is `null`, not `0`).
              founded:
                type:
                  - string
                  - "null"
                description: Founding date (ISO 8601 date). `null` for non-equity types.
              industry:
                type:
                  - string
                  - "null"
                description: Industry classification. `null` for non-equity types.
              cik:
                type:
                  - string
                  - "null"
                description: SEC CIK number. `null` for non-equity / non-US assets.
              about:
                type: object
                description: About block (descriptive static metadata).
                properties:
                  description:
                    type:
                      - string
                      - "null"
                    description: Asset description (may contain Markdown).
                  logo:
                    type:
                      - string
                      - "null"
                    description: Single small-size logo URL; `null` when absent.
                  website:
                    type:
                      - string
                      - "null"
                    description: Official asset/company website URL. `null` when absent.
                  date_added:
                    type: string
                    format: date-time
                    description: ISO 8601 date the asset was added to CoinMarketCap.
              rwa_id:
                type: integer
                description: RWA asset ID; distinct namespace from `crypto_id`.
              asset_type:
                type: string
                description: Asset type. One of `stock`, `commodity`, `currency`, `government_security`, `etf`, `real_estate`. Drives nominal-field nullability above.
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
              primary_exchange:
                type:
                  - string
                  - "null"
                description: Primary listing exchange (e.g. `Nasdaq`). `null` for non-equity types.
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
