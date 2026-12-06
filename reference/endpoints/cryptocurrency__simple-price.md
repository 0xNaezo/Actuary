## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Simple Price

`GET /v2/simple/price`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#simple-price)

Returns a lightweight latest price for one or more cryptocurrencies, with optional inline market cap, 24h volume, 24h change, and freshness timestamp. It is a slimmed-down alternative to [/v3/cryptocurrency/quotes/latest](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#quotes-latest), optimized for the single most common question - "what is X worth right now" - without returning the full `quote` object.

You can look assets up by `id`, `slug`, or `symbol`, and at least one of those is required. The endpoint deliberately does not return supply, rank, market pairs, or descriptive metadata; for any of those, use [/v3/cryptocurrency/quotes/latest](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#quotes-latest) or [/v2/cryptocurrency/info](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#metadata) instead.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v2/simple/price`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 15 to 25 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up), plus 1 credit per `convert` / `convert_id` option beyond the first. The `include_*` flags do not add credits.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/simple/price" \
  --data-urlencode "id=1,1027" \
  --data-urlencode "include_all=true" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v2/simple/price` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.simplePrice({
  query: { id: "1,1027", include_all: true },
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

result = cmc.cryptocurrency.simple_price(id="1,1027", include_all=True)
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

	result, err := cmc.Cryptocurrency.SimplePrice(context.Background(), &coinmarketcap.CryptocurrencySimplePriceParams{
		ID:         coinmarketcap.String("1,1027"),
		IncludeAll: coinmarketcap.Bool(true),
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
path: /v2/simple/price
operationId: getV2SimplePrice
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated CoinMarketCap cryptocurrency IDs. Example: `1,1027`. The preferred identifier - stable and unambiguous. At least one of `id`, `slug`, or `symbol` is required."
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass comma-separated cryptocurrency slugs. Example: `bitcoin,ethereum`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass comma-separated cryptocurrency symbols. Example: `BTC,ETH`. When a symbol matches multiple assets the highest-market-cap match is returned; use `id` to disambiguate."
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate price in up to 120 fiat or cryptocurrency conversions at once by passing a comma-separated list of symbols. Each conversion beyond the first costs 1 additional call credit and is returned as its own entry in `quotes[]`. Cannot be used with `convert_id`.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Same as `convert`, but by CoinMarketCap currency ID instead of symbol. Example: `convert_id=2781`. Cannot be used with `convert`."
  - name: include_market_cap
    in: query
    required: false
    schema:
      type: boolean
    description: Include `market_cap` in each quote object.
  - name: include_24h_volume
    in: query
    required: false
    schema:
      type: boolean
    description: Include `volume_24h` in each quote object.
  - name: include_24h_change
    in: query
    required: false
    schema:
      type: boolean
    description: Include `percent_change_24h` in each quote object.
  - name: include_last_updated
    in: query
    required: false
    schema:
      type: boolean
    description: Include `last_updated` (ISO 8601) in each quote object.
  - name: include_all
    in: query
    required: false
    schema:
      type: boolean
    description: Shortcut to enable `include_market_cap`, `include_24h_volume`, `include_24h_change`, and `include_last_updated` together. When `true` it wins over an individual flag set to `false`. Does not add credits.
  - name: precision
    in: query
    required: false
    schema:
      type: integer
    description: Round all price, market-cap, and volume values to this many decimal places. Omit for full precision.
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: boolean
    description: When multiple assets are requested, skip invalid lookups and return the valid ones rather than failing the whole request.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/V2_Simple_Price_-_Response_Model"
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
    V2_Simple_Price_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          description: Array of asset objects, one per resolved identifier. With `skip_invalid=true`, unresolved identifiers are simply absent.
          items:
            $ref: "#/components/schemas/V2_Simple_Price_-_Item_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    V2_Simple_Price_-_Item_Object:
      type: object
      description: Latest-price entry for a single cryptocurrency.
      required:
        - id
        - name
        - symbol
        - slug
        - quotes
      properties:
        id:
          type: integer
          description: CoinMarketCap cryptocurrency ID.
        name:
          type: string
          description: Cryptocurrency name.
        symbol:
          type: string
          description: Cryptocurrency symbol.
        slug:
          type: string
          description: Cryptocurrency slug.
        quotes:
          type: array
          description: One quote object per `convert` / `convert_id` currency requested.
          items:
            type: object
            required:
              - symbol
              - price
            properties:
              symbol:
                type: string
                description: Convert currency symbol (e.g. `USD`).
              price:
                type: number
                description: Latest price in the convert currency.
              market_cap:
                type: number
                description: Market cap in the convert currency. Present only when `include_market_cap` (or `include_all`) is true.
              volume_24h:
                type: number
                description: 24-hour trading volume in the convert currency. Present only when `include_24h_volume` (or `include_all`) is true.
              percent_change_24h:
                type: number
                description: 24-hour price change percentage. Present only when `include_24h_change` (or `include_all`) is true.
              last_updated:
                type: string
                format: date-time
                description: ISO 8601 timestamp of the price. Present only when `include_last_updated` (or `include_all`) is true.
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
