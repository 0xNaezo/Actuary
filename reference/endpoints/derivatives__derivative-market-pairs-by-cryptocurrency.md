## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Derivative market pairs by cryptocurrency

`GET /v5/cryptocurrency/derivatives/market-pairs/list/latest`

[Back to Derivatives endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives#derivative-market-pairs-by-cryptocurrency)

Returns all active derivative market pairs that CoinMarketCap tracks for a given cryptocurrency, across exchanges.

**Cache / Update frequency:** Every 60 seconds.  
**Plan credit use:** 1 call credit per 250 market pairs returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/cryptocurrency/derivatives/market-pairs/list/latest" \
  --data-urlencode "crypto_id=1" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.derivatives.cryptocurrencyDerivativesMarketPairsListLatest({
  query: { crypto_id: 1, limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.derivatives.cryptocurrency_derivatives_market_pairs_list_latest(
    crypto_id=1,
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
	cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
	if err != nil {
		log.Fatal(err)
	}

	result, err := cmc.Derivatives.CryptocurrencyDerivativesMarketPairsListLatest(context.Background(), &coinmarketcap.DerivativesCryptocurrencyDerivativesMarketPairsListLatestParams{
		CryptoID: coinmarketcap.Int(1),
		Limit:    coinmarketcap.Int(10),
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
path: /v5/cryptocurrency/derivatives/market-pairs/list/latest
operationId: getV5CryptocurrencyDerivativesMarketPairsListLatest
parameters:
  - name: crypto_id
    in: query
    required: false
    schema:
      type: integer
    description: 'A CoinMarketCap cryptocurrency ID. Example: "1"'
  - name: crypto_slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a cryptocurrency "slug" (URL friendly all lowercase shorthand version of name with spaces replaced with hyphens). Example: "bitcoin".'
  - name: crypto_symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a cryptocurrency symbol. Example: "BTC". One "crypto_id", "crypto_slug", *or* "crypto_symbol" is required.'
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
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: "Optionally specify the sort direction. Options: `asc`, `desc`."
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - volume_24h_strict
        - cmc_rank
        - cmc_rank_advanced
        - effective_liquidity
    description: "Optionally specify the field used to sort market pairs. Options: `volume_24h_strict`, `cmc_rank`, `cmc_rank_advanced`, `effective_liquidity`."
  - name: category
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - perpetual
        - futures
    description: "The derivative category of trading this market falls under. Options: `all`, `perpetual`, `futures`."
  - name: fee_type
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - percentage
        - no-fees
        - transactional-mining
        - unknown
    description: The fee type the exchange enforces for this market.
  - name: matched_id
    in: query
    required: false
    schema:
      type: string
    description: Optionally include one or more comma-delimited fiat or cryptocurrency IDs to filter market pairs by. For example `?matched_id=2781` would only return derivative markets matched against USD for the requested exchange. This parameter cannot be used when `matched_symbol` is used.
  - name: matched_symbol
    in: query
    required: false
    schema:
      type: string
    description: Optionally include one or more comma-delimited fiat or cryptocurrency symbols to filter market pairs by. For example `?matched_symbol=USD` would only return derivative markets matched against USD for the requested exchange. This parameter cannot be used when `matched_id` is used.
  - name: center_type
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - cex
        - dex
    description: "Optionally filter by exchange center type. Options: `all`, `cex`, `dex`."
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in multiple currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. A list of supported fiat options can be found [here](https://coinmarketcap.com/api/documentation/guides/standards-and-conventions). Each conversion is returned in its own `quote` object.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: `convert_id=1,2781` would replace `convert=BTC,USD` in your query. This parameter cannot be used when `convert` is used."
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Derivatives_Crypto_Market_Pairs_List_Latest_-_Response_Model"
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
    Derivatives_Crypto_Market_Pairs_List_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Derivatives_Crypto_Market_Pairs_List_Latest_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Derivatives_Crypto_Market_Pairs_List_Latest_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        crypto_id:
          type: integer
          description: The CoinMarketCap ID for this cryptocurrency.
        crypto_name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The symbol of this cryptocurrency.
        num_market_pairs:
          type: integer
          description: Number of derivative market pairs CoinMarketCap tracks for this cryptocurrency across all exchanges.
        market_pairs:
          type: array
          description: Array of derivative market pairs for this cryptocurrency, across exchanges.
          items:
            type: object
            properties:
              market_id:
                type: integer
                description: The CoinMarketCap ID for this market pair.
              market_pair_symbol:
                type: string
                description: Symbol pair identifier as listed on the exchange.
              category:
                type: string
                description: Derivative category.
                enum:
                  - perpetual
                  - futures
              fee_type:
                type: string
                description: Fee type the exchange enforces for this market.
                enum:
                  - percentage
                  - no-fees
                  - transactional-mining
                  - unknown
              outlier_detected:
                type: boolean
                description: Whether this market pair has been flagged as an outlier.
              exclusions:
                type:
                  - array
                  - "null"
                description: Reasons this market pair is excluded from aggregate calculations, if any.
                items:
                  type: string
              exchange:
                type: object
                description: Exchange this market pair is listed on.
                properties:
                  exchange_id:
                    type: integer
                    description: CoinMarketCap ID for the exchange.
                  exchange_name:
                    type: string
                    description: Exchange name.
                  exchange_slug:
                    type: string
                    description: Exchange slug.
              market_pair_base:
                type: object
                description: Base currency of the market pair.
                properties:
                  crypto_id:
                    type: integer
                    description: CoinMarketCap ID for the base currency.
                  symbol:
                    type: string
                    description: CoinMarketCap canonical symbol.
                  exchange_symbol:
                    type: string
                    description: Symbol as listed on the exchange.
                  currency_type:
                    type: string
                    description: Currency type.
                    enum:
                      - cryptocurrency
                      - fiat
              market_pair_quote:
                type: object
                description: Quote currency of the market pair.
                properties:
                  crypto_id:
                    type: integer
                    description: CoinMarketCap ID for the quote currency.
                  symbol:
                    type: string
                    description: CoinMarketCap canonical symbol.
                  exchange_symbol:
                    type: string
                    description: Symbol as listed on the exchange.
                  currency_type:
                    type: string
                    description: Currency type.
                    enum:
                      - cryptocurrency
                      - fiat
              exchange_reported_quotes:
                type: array
                description: Quotes as reported directly by the exchange, one entry per requested conversion currency.
                items:
                  type: object
                  properties:
                    convert_id:
                      type: integer
                      description: CoinMarketCap ID of the conversion currency.
                    convert_symbol:
                      type: string
                      description: Symbol of the conversion currency.
                    price:
                      type: number
                      description: Last reported price in the conversion currency.
                    volume_24h_base:
                      type: number
                      description: 24h trade volume denominated in the base currency.
                    volume_24h_quote:
                      type: number
                      description: 24h trade volume denominated in the conversion currency.
                    open_interest:
                      type: number
                      description: Open interest in the conversion currency.
                    index_price:
                      type: number
                      description: Index price the exchange uses for this contract.
                    index_basis:
                      type: number
                      description: Spread between the contract price and the index price (basis).
                    funding_rate:
                      type: number
                      description: Current funding rate (perpetuals only).
                    last_updated:
                      type: string
                      format: date-time
                      description: Timestamp (RFC 3339 UTC) of the last update from the exchange.
              quotes:
                type: array
                description: CoinMarketCap-normalized quotes, one entry per requested conversion currency.
                items:
                  type: object
                  properties:
                    convert_id:
                      type: integer
                      description: CoinMarketCap ID of the conversion currency.
                    convert_symbol:
                      type: string
                      description: Symbol of the conversion currency.
                    price:
                      type: number
                      description: Normalized last price in the conversion currency.
                    volume_24h:
                      type: number
                      description: Normalized 24h trade volume in the conversion currency.
                    open_interest:
                      type: number
                      description: Normalized open interest in the conversion currency.
                    last_updated:
                      type: string
                      format: date-time
                      description: Timestamp (RFC 3339 UTC) of the last update.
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
