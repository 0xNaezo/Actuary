## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# List derivatives exchanges

`GET /v5/exchange/derivatives/list`

[Back to Derivatives endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/derivatives#list-derivatives-exchanges)

Returns the list of derivatives exchanges CoinMarketCap tracks, sorted by 24-hour derivative volume in descending order by default. Only exchanges with active derivative trading (open interest or derivative volume > 0) are returned.

**Cache / Update frequency:** Every 60 seconds.  
**Plan credit use:** 1 call credit per 250 exchanges returned (rounded up) and 1 additional call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/exchange/derivatives/list" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.derivatives.exchangeDerivativesList({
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

result = cmc.derivatives.exchange_derivatives_list(limit=10)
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

	result, err := cmc.Derivatives.ExchangeDerivativesList(context.Background(), &coinmarketcap.DerivativesExchangeDerivativesListParams{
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
path: /v5/exchange/derivatives/list
operationId: getV5ExchangeDerivativesList
parameters:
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
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - name
        - volume_24h
        - volume_24h_adjusted
        - exchange_score
    description: "Optionally specify the field used to sort the list of exchanges. Options: `name`, `volume_24h`, `volume_24h_adjusted`, `exchange_score`."
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: "Optionally specify the sort direction. Options: `asc`, `desc`."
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
        $ref: "#/components/schemas/Derivatives_Exchanges_List_-_Response_Model"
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
    Derivatives_Exchanges_List_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Derivatives_Exchanges_List_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Derivatives_Exchanges_List_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        exchanges:
          type: array
          description: Array of derivatives exchanges, sorted per the `sort` and `sort_dir` parameters.
          items:
            type: object
            properties:
              exchange_id:
                type: integer
                description: The CoinMarketCap ID for this exchange.
              exchange_name:
                type: string
                description: The name of this exchange.
              exchange_slug:
                type: string
                description: The slug for this exchange.
              num_market_pairs:
                type: integer
                description: Number of active derivative market pairs CoinMarketCap tracks for this exchange.
              fiats:
                type: array
                description: Fiat currencies accepted by this exchange.
                items:
                  type: string
              traffic_score:
                type: number
                description: CoinMarketCap's traffic score for this exchange.
              rank:
                type: integer
                description: CoinMarketCap derivative-volume rank for this exchange (lower is higher).
              exchange_score:
                type: number
                description: CoinMarketCap's overall exchange score.
              liquidity_score:
                type: number
                description: CoinMarketCap's liquidity score for this exchange's derivatives markets.
              last_updated:
                type: string
                format: date-time
                description: Timestamp (RFC 3339 UTC) of the last update for this exchange's aggregate stats.
              quotes:
                type: array
                description: Per-conversion-currency aggregate quotes, one entry per requested `convert` / `convert_id`.
                items:
                  type: object
                  properties:
                    convert_id:
                      type: integer
                      description: CoinMarketCap ID of the conversion currency.
                    convert_symbol:
                      type: string
                      description: Symbol of the conversion currency.
                    open_interest:
                      type: number
                      description: Aggregate open interest across this exchange's derivative markets, in the conversion currency.
                    open_interest_usd:
                      type: number
                      description: Aggregate open interest in USD.
                    derivative_volume:
                      type: number
                      description: Aggregate 24h derivative trade volume in the conversion currency.
                    derivative_volume_usd:
                      type: number
                      description: Aggregate 24h derivative trade volume in USD.
                    maker_fees:
                      type: number
                      description: Maker fee charged by this exchange (percentage).
                    taker_fees:
                      type: number
                      description: Taker fee charged by this exchange (percentage).
                    last_updated:
                      type: string
                      format: date-time
                      description: Timestamp (RFC 3339 UTC) of the last update for this quote.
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
