## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Latest Liquidations by Cryptocurrency

`GET /v5/derivatives/liquidations/cryptocurrency/list/latest`

[Back to Derivatives endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives#latest-liquidations-by-cryptocurrency)

Returns a paginated, sorted list of cryptocurrencies, each with its perpetual and futures liquidation values over rolling 1-hour, 4-hour, and 24-hour windows, aggregated across every exchange that trades its derivatives. This is the per-coin leaderboard shown on the [CoinMarketCap liquidations chart](https://coinmarketcap.com/charts/liquidations/). When you call it without any filters, it returns every tracked cryptocurrency sorted by `total_liquidations_24h` in descending order.

A cryptocurrency that has no tracked derivative markets, or that has recorded no liquidations across any of the tracked windows, is left out of the list entirely. As a result, a request whose filter matches only such cryptocurrencies still succeeds: it returns an empty list with `total_size` set to `0` rather than failing with an error.

When you filter by `symbol` and that symbol is shared by more than one active cryptocurrency, every matching coin is returned. To target a single coin unambiguously, filter by `crypto_id` instead.

**Cache / Update frequency:** Every 60 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up), plus 1 credit per `convert` / `convert_id` option beyond the first.  
**CMC equivalent page:** [coinmarketcap.com/charts/liquidations/](https://coinmarketcap.com/charts/liquidations/)

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/derivatives/liquidations/cryptocurrency/list/latest" \
  --data-urlencode "crypto_id=1,1027" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.derivatives.liquidationsCryptocurrencyListLatest({
  query: { crypto_id: "1,1027" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.derivatives.liquidations_cryptocurrency_list_latest(
    crypto_id="1,1027",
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
	cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
	if err != nil {
		log.Fatal(err)
	}

	result, err := cmc.Derivatives.LiquidationsCryptocurrencyListLatest(context.Background(), &coinmarketcap.DerivativesLiquidationsCryptocurrencyListLatestParams{
		CryptoID: coinmarketcap.String("1,1027"),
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
path: /v5/derivatives/liquidations/cryptocurrency/list/latest
operationId: getV5DerivativesLiquidationsCryptocurrencyListLatest
parameters:
  - name: crypto_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally filter to one or more comma-separated CoinMarketCap cryptocurrency IDs. Example: `1,1027`. Cannot be combined with `crypto_slug` or `symbol`."
  - name: crypto_slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively filter by comma-separated cryptocurrency slugs. Example: `bitcoin,ethereum`. Cannot be combined with `crypto_id` or `symbol`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively filter by comma-separated cryptocurrency symbols. Example: `BTC,ETH`. Cannot be combined with `crypto_id` or `crypto_slug`."
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: boolean
    description: "Pass `true` to relax request validation: nonexistent identifiers in a filter list are skipped and valid ones are still returned. When `false`, any nonexistent value fails the request with `4001`."
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - total_liquidations_1h
        - total_liquidations_4h
        - total_liquidations_24h
    description: Field to sort the list by (values compared in USD terms).
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: Direction to order against the `sort` field.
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
    description: Optionally specify the number of results to return. Use with `start` to page through the list.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate values in up to 120 fiat or cryptocurrency conversions at once by passing a comma-separated list of symbols. Example: `EUR,BTC`. Each conversion beyond the first costs 1 additional call credit and is returned as its own entry in `quotes[]`. Cannot be used with `convert_id`. Defaults to USD when both are omitted."
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Same as `convert`, but by CoinMarketCap currency ID instead of symbol. Example: `convert_id=2781`. Cannot be used with `convert`. Defaults to `2781` (USD) when both are omitted."
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Liquidations_By_Cryptocurrency_-_Response_Model"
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
    Liquidations_By_Cryptocurrency_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Liquidations_By_Cryptocurrency_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Liquidations_By_Cryptocurrency_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        cryptocurrencies:
          type: array
          description: One object per cryptocurrency, ordered by `sort` / `sort_dir`. Never a bare array at `data`.
          items:
            type: object
            properties:
              crypto_id:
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
              cmc_rank:
                type: integer
                description: The coin's CoinMarketCap market-cap rank.
              quotes:
                type: array
                description: One entry per requested convert currency.
                items:
                  type: object
                  properties:
                    crypto_id:
                      type: integer
                      description: CoinMarketCap ID of the convert currency (e.g. `2781` for USD). Always present.
                    symbol:
                      type: string
                      description: Symbol of the convert currency (e.g. `USD`). Always present.
                    total_liquidations_1h:
                      type: number
                      description: Total notional liquidated in the rolling 1h window, in the convert currency.
                    long_liquidations_1h:
                      type: number
                      description: Longs liquidated (forced sells) in the rolling 1h window.
                    short_liquidations_1h:
                      type: number
                      description: Shorts liquidated (forced buys) in the rolling 1h window.
                    total_liquidations_4h:
                      type: number
                      description: Total notional liquidated in the rolling 4h window.
                    long_liquidations_4h:
                      type: number
                      description: Longs liquidated (forced sells) in the rolling 4h window.
                    short_liquidations_4h:
                      type: number
                      description: Shorts liquidated (forced buys) in the rolling 4h window.
                    total_liquidations_24h:
                      type: number
                      description: Total notional liquidated in the rolling 24h window.
                    long_liquidations_24h:
                      type: number
                      description: Longs liquidated (forced sells) in the rolling 24h window.
                    short_liquidations_24h:
                      type: number
                      description: Shorts liquidated (forced buys) in the rolling 24h window.
                    last_updated:
                      type: string
                      format: date-time
                      description: ISO 8601 timestamp of the last aggregation for this quote.
        total_size:
          type: integer
          description: Total number of matching cryptocurrencies across all pages. Placed after the `cryptocurrencies[]` array.
        has_more:
          type: boolean
          description: "`true` if more records exist beyond this page, else `false`. Placed after the `cryptocurrencies[]` array."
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
