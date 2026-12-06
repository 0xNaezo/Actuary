## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# RWA List

`GET /v5/real-world-assets/assets/list`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#rwa-list)

Returns a paginated list of tracked Real-World Asset (RWA) assets with their tokenized aggregate quotes — average tokenized price, tokenized market cap, and 24h tokenized volume. Static metadata is **not** returned here — use `/v5/real-world-assets/info` for that. Mirrors the `/listings` market-data convention. Results default to `rwa_rank` ascending.

**Cache / Update frequency:** Every 1 minute.  
**Plan credit use:** 1 call credit per 250 RWA assets returned (rounded up), plus 1 credit per `convert`/`convert_id` beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/assets/list" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.assetsList({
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

result = cmc.real_world_assets.assets_list(limit=10)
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

	result, err := cmc.RealWorldAssets.AssetsList(context.Background(), &coinmarketcap.RealWorldAssetsAssetsListParams{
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
path: /v5/real-world-assets/assets/list
operationId: getV5RealWorldAssetsAssetsList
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
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - rwa_rank
        - tokenized_market_cap
        - tokenized_volume_24h
        - average_tokenized_price
        - symbol
    description: "Optionally specify the field used to sort the list. Options: `rwa_rank`, `tokenized_market_cap`, `tokenized_volume_24h`, `average_tokenized_price`, `symbol`."
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: "Optionally specify the sort direction. Options: `asc`, `desc`."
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
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. Each conversion is returned in its own "quote" object. This parameter cannot be used when `convert_id` is used.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=2781 would replace convert=USD in your query. This parameter cannot be used when `convert` is used."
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
        $ref: "#/components/schemas/RWA_Asset_List_-_Response_Model"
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
    RWA_Asset_List_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Asset_List_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Asset_List_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_assets:
          type: array
          description: Array of RWA asset objects (market data), sorted per the `sort` parameter.
          items:
            type: object
            properties:
              rwa_id:
                type:
                  - integer
                  - "null"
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
                type:
                  - boolean
                  - "null"
                description: "`true` if at least one token exists for this asset; `false` if there are no tokenized assets."
              average_tokenized_price:
                type:
                  - number
                  - "null"
                description: Aggregate price across the underlying tokens.
              tokenized_market_cap:
                type:
                  - number
                  - "null"
                description: Aggregate tokenized market cap.
              tokenized_volume_24h:
                type:
                  - number
                  - "null"
                description: Aggregate 24h tokenized volume.
              last_updated:
                type: string
                format: date-time
                description: ISO 8601 timestamp of the market data.
              quotes:
                type: array
                description: Convertible tokenized values; one object per `convert`/`convert_id` currency.
                items:
                  type: object
                  properties:
                    crypto_id:
                      type: integer
                      description: CoinMarketCap ID of the quote currency.
                    symbol:
                      type: string
                      description: Symbol of the quote currency.
                    average_tokenized_price:
                      type:
                        - number
                        - "null"
                      description: Aggregate tokenized price in the converted currency.
                    tokenized_market_cap:
                      type:
                        - number
                        - "null"
                      description: Aggregate tokenized market cap in the converted currency.
                    tokenized_volume_24h:
                      type:
                        - number
                        - "null"
                      description: Aggregate 24h tokenized volume in the converted currency.
                    last_updated:
                      type: string
                      format: date-time
                      description: ISO 8601 timestamp of the quote.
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
