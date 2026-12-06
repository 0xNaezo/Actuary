## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Historical

`GET /v1/exchange/quotes/historical`

[Back to Exchange endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange#quotes-historical-2)

Returns an interval of historic quotes for any exchange based on time and interval parameters.

**Technical Notes**
- A historic quote for every "interval" period between your "time_start" and "time_end" will be returned.  
- If a "time_start" is not supplied, the "interval" will be applied in reverse from "time_end".  
- If "time_end" is not supplied, it defaults to the current time.  
- At each "interval" period, the historic quote that is closest in time to the requested time will be returned.  
- If no historic quotes are available in a given "interval" period up until the next interval period, it will be skipped. 
- This endpoint supports requesting multiple exchanges in the same call. Please note the API response will be wrapped in an additional object in this case.   

**Interval Options**  
There are 2 types of time interval formats that may be used for "interval".  

The first are calendar year and time constants in UTC time:  
**"hourly"** - Get the first quote available at the beginning of each calendar hour.  
**"daily"** - Get the first quote available at the beginning of each calendar day.  
**"weekly"** - Get the first quote available at the beginning of each calendar week.  
**"monthly"** - Get the first quote available at the beginning of each calendar month.  
**"yearly"** - Get the first quote available at the beginning of each calendar year.  

The second are relative time intervals.  
**"m"**: Get the first quote available every "m" minutes (60 second intervals). Supported minutes are: "5m", "10m", "15m", "30m", "45m".  
**"h"**: Get the first quote available every "h" hours (3600 second intervals). Supported hour intervals are: "1h", "2h", "3h", "4h", "6h", "12h".  
**"d"**: Get the first quote available every "d" days (86400 second intervals). Supported day intervals are: "1d", "2d", "3d", "7d", "14d", "15d", "30d", "60d", "90d", "365d".

- Basic (intraday: 1 month, daily: 1 year)
- Builder (intraday: 1 month, daily: 3 years)
- Startup (intraday: 1 month, daily: from 2018)
- Growth (intraday: 3 months, daily: from 2018)
- Professional (intraday: 12 months, daily: from 2018)
- Enterprise (intraday: from 2018, daily: from 2018)

**Note:** Intraday = `5m-12h` intervals, Daily = `1d-1y` intervals

**Note:** You may use the /exchange/map endpoint to receive a list of earliest historical dates that may be fetched for each exchange as  `first_historical_data`. This timestamp will either be the date CoinMarketCap first started tracking the exchange or 2018-04-26T00:45:00.000Z, the earliest date this type of historical data is available for.
  
**Cache / Update frequency:** Every 5 minutes.  
**Plan credit use:** 1 call credit per 100 historical data points returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/exchange/quotes/historical" \
  --data-urlencode "id=270" \
  --data-urlencode "count=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.exchange.quotesHistorical({
  query: { id: "270", count: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.exchange.quotes_historical(id="270", count=10)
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

	result, err := cmc.Exchange.QuotesHistorical(context.Background(), &coinmarketcap.ExchangeQuotesHistoricalParams{
		ID:    coinmarketcap.String("270"),
		Count: coinmarketcap.Float64(10),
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
path: /v1/exchange/quotes/historical
operationId: getV1ExchangeQuotesHistorical
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'One or more comma-separated exchange CoinMarketCap ids. Example: "24,270"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively, one or more comma-separated exchange names in URL friendly shorthand "slug" format (all lowercase, spaces replaced with hyphens). Example: "binance,kraken". At least one "id" *or* "slug" is required.'
  - name: time_start
    in: query
    required: false
    schema:
      type: string
    description: Timestamp (Unix or ISO 8601) to start returning quotes for. Optional, if not passed, we'll return quotes calculated in reverse from "time_end".
  - name: time_end
    in: query
    required: false
    schema:
      type: string
    description: Timestamp (Unix or ISO 8601) to stop returning quotes for (inclusive). Optional, if not passed, we'll default to the current time. If no "time_start" is passed, we return quotes in reverse order starting from this time.
  - name: count
    in: query
    required: false
    schema:
      type: number
    description: The number of interval periods to return results for. Optional, required if both "time_start" and "time_end" aren't supplied. The default is 10 items. The current query limit is 10000.
  - name: interval
    in: query
    required: false
    schema:
      type: string
      enum:
        - yearly
        - monthly
        - weekly
        - daily
        - hourly
        - 5m
        - 10m
        - 15m
        - 30m
        - 45m
        - 1h
        - 2h
        - 3h
        - 4h
        - 6h
        - 12h
        - 24h
        - 1d
        - 2d
        - 3d
        - 7d
        - 14d
        - 15d
        - 30d
        - 60d
        - 90d
        - 365d
    description: Interval of time to return data points for. See details in endpoint description.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: By default market quotes are returned in USD. Optionally calculate market quotes in up to 3 other fiat currencies or cryptocurrencies.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when `convert` is used."
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Exchange_Historical_Quotes_-_Response_Model"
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
    Exchange_Historical_Quotes_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          description: "One exchange returns the exchange object itself. Several exchanges return an object map with one entry per exchange, keyed by the identifiers you sent: exchange IDs for `id` requests and slugs for `slug` requests."
          oneOf:
            - $ref: "#/components/schemas/Exchange_Historical_Quotes_-_Results_map"
            - $ref: "#/components/schemas/Exchange_Historical_Quotes_-_exchange_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Exchange_Historical_Quotes_-_Results_map:
      type: object
      description: One entry per exchange requested, keyed by the exchange ID or slug you sent.
      additionalProperties:
        $ref: "#/components/schemas/Exchange_Historical_Quotes_-_exchange_object"
    Exchange_Historical_Quotes_-_exchange_object:
      type: object
      description: An exchange and its historical quotes.
      required:
        - id
        - name
        - slug
        - quotes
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
        quotes:
          $ref: "#/components/schemas/Exchange_Historical_Quotes_-_Interval_Quotes_array"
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
    Exchange_Historical_Quotes_-_Interval_Quotes_array:
      type: array
      description: An array of quotes for each interval for this exchange.
      required:
        - Exchange Historical Quotes - nterval Quote object
      items:
        $ref: "#/components/schemas/Exchange_Historical_Quotes_-_nterval_Quote_object"
    Exchange_Historical_Quotes_-_nterval_Quote_object:
      type: object
      description: An object containing details for the current interval quote.
      required:
        - timestamp
        - num_market_pairs
        - quote
      properties:
        timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this historical quote was recorded.
        num_market_pairs:
          type: number
          description: Number of market pairs available at the current historical interval.
        quote:
          $ref: "#/components/schemas/Exchange_Historical_Quotes_-_Quote_currency_map"
    Exchange_Historical_Quotes_-_Quote_currency_map:
      type: object
      description: A map of market details for this quote in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Exchange_Historical_Quotes_-_Currency_Quote_object"
    Exchange_Historical_Quotes_-_Currency_Quote_object:
      type: object
      description: The market details for the current interval and currency conversion option. The map key being the curency symbol.
      required:
        - volume_24h
        - timestamp
      properties:
        volume_24h:
          type: number
          description: Combined 24 hour volume for all market pairs on this exchange at the current historical interval.
        timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced for this conversion.
```
