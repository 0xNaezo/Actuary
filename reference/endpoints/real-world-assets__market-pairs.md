## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Market Pairs

`GET /v5/real-world-assets/market-pairs/list`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#market-pairs)

Lists all active markets CoinMarketCap tracks for a single Real-World Asset (RWA) asset's underlying tokens. Requires exactly one of `rwa_id`, `rwa_slug`, or `symbol`. Mirrors `/v1/cryptocurrency/market-pairs/latest`.

**Cache / Update frequency:** Every 1 minute.  
**Plan credit use:** 1 call credit per 250 market pairs returned (rounded up), plus 1 credit per `convert`/`convert_id` beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/market-pairs/list" \
  --data-urlencode "rwa_id=2" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.marketPairsList({
  query: { rwa_id: "2", limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.real_world_assets.market_pairs_list(rwa_id="2", limit=10)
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

	result, err := cmc.RealWorldAssets.MarketPairsList(context.Background(), &coinmarketcap.RealWorldAssetsMarketPairsListParams{
		RwaID: coinmarketcap.String("2"),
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
path: /v5/real-world-assets/market-pairs/list
operationId: getV5RealWorldAssetsMarketPairsList
parameters:
  - name: rwa_id
    in: query
    required: false
    schema:
      type: string
    description: "A single RWA asset by `rwa_id`. Example: `2`. Only one identifier type (`rwa_id`, `rwa_slug`, or `symbol`) may be used per request."
  - name: rwa_slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass the RWA asset slug. Example: `nvidia`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass the RWA asset symbol / ticker. Example: `NVDA`."
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - volume_24h
        - price
    description: "Optionally specify the field used to sort the market pairs. Options: `volume_24h`, `price`."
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
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/RWA_Market_Pairs_-_Response_Model"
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
    RWA_Market_Pairs_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Market_Pairs_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Market_Pairs_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_id:
          type: integer
          description: The RWA asset the market pairs belong to.
        name:
          type: string
          description: Asset display name.
        symbol:
          type: string
          description: Asset symbol / ticker.
        num_market_pairs:
          type: integer
          description: Total number of active market pairs for the asset.
        market_pairs:
          type: array
          description: Array of market pair objects.
          items:
            type: object
            properties:
              exchange:
                type: object
                description: Exchange listing the pair.
                properties:
                  exchange_id:
                    type: integer
                    description: CoinMarketCap exchange ID.
                  name:
                    type: string
                    description: Exchange name.
                  slug:
                    type: string
                    description: Exchange slug.
              market_id:
                type: integer
                description: CoinMarketCap market (pair) ID.
              market_pair:
                type: string
                description: Pair label, e.g. `NVDAX/USDT`.
              category:
                type: string
                description: Market category. One of `spot`, `derivatives`, `otc`, `perpetual`.
                enum:
                  - spot
                  - derivatives
                  - otc
                  - perpetual
              fee_type:
                type: string
                description: Fee type. One of `percentage`, `no-fees`, `transactional-mining`, `unknown`.
                enum:
                  - percentage
                  - no-fees
                  - transactional-mining
                  - unknown
              market_pair_base:
                type: object
                description: Base side of the pair (the RWA token).
                properties:
                  crypto_id:
                    type: integer
                    description: Underlying token's CoinMarketCap cryptocurrency ID.
                  symbol:
                    type: string
                    description: Symbol.
                  exchange_symbol:
                    type: string
                    description: Symbol as the exchange labels it.
                  currency_type:
                    type: string
                    description: Currency type. One of `cryptocurrency`, `fiat`.
                    enum:
                      - cryptocurrency
                      - fiat
              market_pair_quote:
                type: object
                description: Quote side of the pair.
                properties:
                  crypto_id:
                    type: integer
                    description: Underlying token's CoinMarketCap cryptocurrency ID.
                  symbol:
                    type: string
                    description: Symbol.
                  exchange_symbol:
                    type: string
                    description: Symbol as the exchange labels it.
                  currency_type:
                    type: string
                    description: Currency type. One of `cryptocurrency`, `fiat`.
                    enum:
                      - cryptocurrency
                      - fiat
              exchange_reported_quotes:
                type: object
                description: Price and volume as reported directly by the exchange, in the pair's quote currency.
                properties:
                  price:
                    type: number
                    description: Reported price.
                  volume_24h_base:
                    type: number
                    description: 24h volume in base units.
                  volume_24h_quote:
                    type: number
                    description: 24h volume in quote units.
                  last_updated:
                    type: string
                    format: date-time
                    description: ISO 8601 timestamp.
              quotes:
                type: array
                description: Converted price/volume; one object per `convert`/`convert_id` currency.
                items:
                  type: object
                  properties:
                    crypto_id:
                      type: integer
                      description: CoinMarketCap ID of the quote currency.
                    symbol:
                      type: string
                      description: Symbol of the quote currency.
                    price:
                      type: number
                      description: Converted price.
                    volume_24h:
                      type: number
                      description: Converted 24h volume.
                    last_updated:
                      type: string
                      format: date-time
                      description: ISO 8601 timestamp.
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
