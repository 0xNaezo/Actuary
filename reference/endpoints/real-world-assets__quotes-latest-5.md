## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Latest

`GET /v5/real-world-assets/quotes/latest`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#quotes-latest-5)

Returns the latest market data for one or more Real-World Asset (RWA) assets: tokenized aggregate values (average tokenized price, market cap, 24h volume), the underlying on-chain tokens with their individual prices, and the TradFi markets where the asset trades. A zoom-in on specific assets by identifier, in contrast to the paginated `/v5/real-world-assets/assets/list`. No static metadata here — use `/v5/real-world-assets/info`. At least one of `rwa_id`, `rwa_slug`, or `symbol` is required, and only one identifier type may be used per request.

**Cache / Update frequency:** Every 60 seconds.  
**Plan credit use:** 1 call credit per 250 RWA assets returned (rounded up), plus 1 credit per `convert`/`convert_id` beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/quotes/latest" \
  --data-urlencode "rwa_id=1,2" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.quotesLatest({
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

result = cmc.real_world_assets.quotes_latest(rwa_id="1,2")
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

	result, err := cmc.RealWorldAssets.QuotesLatest(context.Background(), &coinmarketcap.RealWorldAssetsQuotesLatestParams{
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
path: /v5/real-world-assets/quotes/latest
operationId: getV5RealWorldAssetsQuotesLatest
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
        $ref: "#/components/schemas/RWA_Quotes_Latest_-_Response_Model"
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
    RWA_Quotes_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Quotes_Latest_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Quotes_Latest_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        rwa_assets:
          type: array
          description: Array of RWA asset objects (latest market data), one per requested asset.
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
              tokens:
                type: array
                description: Underlying on-chain tokens representing this asset. May be empty when the asset has no tokenized representation.
                items:
                  type: object
                  properties:
                    crypto_id:
                      type: integer
                      description: CoinMarketCap cryptocurrency ID of the token.
                    symbol:
                      type:
                        - string
                        - "null"
                      description: Token symbol.
                    name:
                      type:
                        - string
                        - "null"
                      description: Token name.
                    issuer_id:
                      type:
                        - string
                        - "null"
                      description: Issuer ID (24-char hex); `null` when the token is not linked to a tracked issuer.
                    issuer_name:
                      type:
                        - string
                        - "null"
                      description: Token issuer name (e.g. Backed Finance, Paxos); `null` when unknown.
                    price:
                      type:
                        - number
                        - "null"
                      description: Token price in USD; `null` when unavailable.
                    market_cap:
                      type:
                        - number
                        - "null"
                      description: Token market cap; `null` when unavailable.
                    volume_24h:
                      type:
                        - number
                        - "null"
                      description: Token 24h volume; `null` when unavailable.
              tradfi_markets:
                type: array
                description: Crypto exchanges where the tokenized asset trades. May be empty if no tracked market exists for this asset.
                items:
                  type: object
                  properties:
                    exchange:
                      type: object
                      description: Exchange listing the market.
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
                    ticker:
                      type: string
                      description: The ticker as listed on that exchange.
                    market_url:
                      type: string
                      description: Direct link to the market/trading page on the exchange.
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
                      type: number
                      description: Aggregate tokenized price in the converted currency.
                    tokenized_market_cap:
                      type: number
                      description: Aggregate tokenized market cap in the converted currency.
                    tokenized_volume_24h:
                      type: number
                      description: Aggregate 24h tokenized volume in the converted currency.
                    last_updated:
                      type: string
                      format: date-time
                      description: ISO 8601 timestamp of the quote.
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
