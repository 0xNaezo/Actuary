## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Latest

`GET /v1/exchange/quotes/latest`

[Back to Exchange endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange#quotes-latest-2)

Returns the latest aggregate market data for 1 or more exchanges. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

- ~~Basic~~
- ~~Builder~~
- ~~Startup~~
- Growth
- Professional
- Enterprise

**Cache / Update frequency:** Every 60 seconds.
**Plan credit use:** 1 call credit per 250 exchanges returned (rounded up) and 1 call credit per `convert` option beyond the first.

***NOTE:** “exchange_score" will be deprecated on 4 November 2024.*

*After this date, the "exchange_score" field return null from these endpoints. We encourage users to review and update their implementations accordingly to avoid any disruptions.*

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/exchange/quotes/latest" \
  --data-urlencode "id=270" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.exchange.quotesLatest({
  query: { id: "270" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.exchange.quotes_latest(id="270")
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

	result, err := cmc.Exchange.QuotesLatest(context.Background(), &coinmarketcap.ExchangeQuotesLatestParams{
		ID: coinmarketcap.String("270"),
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
path: /v1/exchange/quotes/latest
operationId: getV1ExchangeQuotesLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'One or more comma-separated CoinMarketCap exchange IDs. Example: "1,2"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively, pass a comma-separated list of exchange "slugs" (URL friendly all lowercase shorthand version of name with spaces replaced with hyphens). Example: "binance,gdax". At least one "id" *or* "slug" is required.'
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. A list of supported fiat options can be found [here](https://coinmarketcap.com/api/documentation/guides/standards-and-conventions). Each conversion is returned in its own "quote" object.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when `convert` is used."
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `num_market_pairs,traffic_score,rank,exchange_score,liquidity_score,effective_liquidity_24h` to include all auxiliary fields.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Exchange_Quotes_Latest_-_Response_Model"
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
    Exchange_Quotes_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Exchange_Quotes_Latest_-_Exchange_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Exchange_Quotes_Latest_-_Exchange_Results_map:
      type: object
      description: A map of exchange objects by ID or slugs (as used in query parameters).
      additionalProperties:
        $ref: "#/components/schemas/Exchange_Quotes_Latest_-_Exchange_object"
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
    Exchange_Quotes_Latest_-_Exchange_object:
      type: object
      description: An exchange object for each requested.
      required:
        - id
        - name
        - slug
        - num_market_pairs
        - last_updated
        - quote
      properties:
        id:
          type: integer
          description: The CoinMarketCap exchange ID.
        name:
          type: string
          description: The exchange name.
        slug:
          type: string
          description: The exchange slug.
        num_market_pairs:
          type: integer
          description: The number of active trading pairs available for this exchange.
        exchange_score:
          type:
            - number
            - "null"
          description: The exchange score.
        liquidity_score:
          type: number
          description: The liquidity score.
        rank:
          type: integer
          description: The exchange rank.
        traffic_score:
          type: number
          description: The traffic score.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this exchange's market data was updated.
        quote:
          $ref: "#/components/schemas/Exchange_Quotes_Latest_-_Quote_map"
        num_coins:
          type: integer
          description: Number of distinct coins traded on this exchange.
    Exchange_Quotes_Latest_-_Quote_map:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Exchange_Quotes_Latest_-_Quote_object"
    Exchange_Quotes_Latest_-_Quote_object:
      type: object
      description: A market quote in the currency conversion option.
      required:
        - last_updated
        - volume_24h
        - volume_24h_adjusted
        - volume_7d
        - volume_30d
        - percent_change_volume_24h
        - percent_change_volume_7d
        - percent_change_volume_30d
      properties:
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced for this conversion.
        volume_24h:
          type: number
          description: Reported 24 hour volume in the specified currency.
        volume_24h_adjusted:
          type: number
          description: Adjusted 24 hour volume in the specified currency for spot markets excluding markets with no fees and transaction mining.
        volume_7d:
          type: number
          description: 7 day volume in the specified currency.
        volume_30d:
          type: number
          description: 30 day volume in the specified currency.
        percent_change_volume_24h:
          type: number
          description: 24 hour percent change in the specified currency.
        percent_change_volume_7d:
          type: number
          description: 7 day percent change in the specified currency.
        percent_change_volume_30d:
          type: number
          description: 30 day percent change in the specified currency.
        effective_liquidity_24h:
          type: number
          description: 24 hour liquidity in the specified currency.
        derivative_volume:
          type:
            - number
            - "null"
          description: Reported 24 hour derivative volume in the specified currency.
        spot_volume:
          type: number
          description: Reported 24 hour spot volume in the specified currency.
        derivative_volume_usd:
          type:
            - number
            - "null"
          description: Aggregate 24h derivative trade volume in USD.
        spot_volume_usd:
          type: number
          description: Reported all time spot volume in the specified currency.
        open_interest:
          type:
            - number
            - "null"
          description: Reported 24 hour derivative open interest in the specified currency.
```
