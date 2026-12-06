## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Historical

`GET /v3/cryptocurrency/quotes/historical`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#quotes-historical)

Returns an interval of historic market quotes for any cryptocurrency based on time and interval parameters.

**Please note**: This documentation relates to our updated V3 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

**Technical Notes**  
- A historic quote for every "interval" period between your "time_start" and "time_end" will be returned.  
- If a "time_start" is not supplied, the "interval" will be applied in reverse from "time_end".  
- If "time_end" is not supplied, it defaults to the current time.  
- At each "interval" period, the historic quote that is closest in time to the requested time will be returned.  
- If no historic quotes are available in a given "interval" period up until the next interval period, it will be skipped.  

**Implementation Tips**
- Want to get the last quote of each UTC day? Don't use "interval=daily" as that returns the first quote. Instead use "interval=24h" to repeat a specific timestamp search every 24 hours and pass ex. "time_start=2019-01-04T23:59:00.000Z" to query for the last record of each UTC day.
- This endpoint supports requesting multiple cryptocurrencies in the same call. Please note the API response will be wrapped in an additional object in this case.  
  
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
- Startup (intraday: 1 month, daily: from 2010)
- Growth (intraday: 3 months, daily: from 2010)
- Professional (intraday: 12 months, daily: from 2010)
- Enterprise (intraday: from 2010, daily: from 2010)

**Note:** Intraday = `5m-12h` intervals, Daily = `1d-1y` intervals

**Cache / Update frequency:** Every 5 minutes.    
**Plan credit use:** 1 call credit per 100 historical data points returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/historical" \
  --data-urlencode "id=1" \
  --data-urlencode "count=10" \
  --data-urlencode "interval=1d" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.quotesHistorical({
  query: { id: "1", count: 10, interval: "1d" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.quotes_historical(id="1", count=10, interval="1d")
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

	result, err := cmc.Cryptocurrency.QuotesHistorical(context.Background(), &coinmarketcap.CryptocurrencyQuotesHistoricalParams{
		ID:       coinmarketcap.String("1"),
		Count:    coinmarketcap.Float64(10),
		Interval: coinmarketcap.Ptr(coinmarketcap.GetV3CryptocurrencyQuotesHistoricalParamsInterval("1d")),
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
path: /v3/cryptocurrency/quotes/historical
operationId: getV3CryptocurrencyQuotesHistorical
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'One or more comma-separated CoinMarketCap cryptocurrency IDs. Example: "1,2"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one or more comma-separated cryptocurrency symbols. Example: "BTC,ETH". At least one "id" *or* "symbol" is required for this request.'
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
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `price,volume,market_cap,circulating_supply,total_supply,quote_timestamp,is_active,is_fiat,search_interval` to include all auxiliary fields.
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: boolean
    description: Pass `true` to relax request validation rules. When requesting records on multiple cryptocurrencies an error is returned if no match is found for 1 or more requested cryptocurrencies. If set to true, invalid lookups will be skipped allowing valid cryptocurrencies to still be returned.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Response_Model"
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
    Cryptocurrency_Quotes_Historical_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          description: |-
            The shape depends on the endpoint version and on the identifiers you send:

            - **One cryptocurrency (v1 and v2)** - one `id`, or one `symbol` on v1, returns the cryptocurrency object itself.
            - **Object map** - several `id` or `symbol` values on v1 and v2, and every v3 request, return an object map keyed by the identifiers you sent (IDs or symbols).
            - **Symbol lookups (v2 and v3)** - each map value is an array of all cryptocurrencies that share the symbol, even when you send one symbol.
          oneOf:
            - $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Results_map"
            - $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Result_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Quotes_Historical_-_Results_map:
      type: object
      description: One entry per identifier you sent, keyed by cryptocurrency ID or symbol.
      additionalProperties:
        oneOf:
          - $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Result_object"
          - type: array
            items:
              $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Result_object"
    Cryptocurrency_Quotes_Historical_-_Result_object:
      type: object
      description: A cryptocurrency and its historical quotes.
      required:
        - id
        - name
        - symbol
        - quotes
      properties:
        id:
          type: integer
          description: The CoinMarketCap cryptocurrency ID.
        name:
          type: string
          description: The cryptocurrency name.
        symbol:
          type: string
          description: The cryptocurrency symbol.
        is_active:
          type: integer
          description: 1 if this cryptocurrency has at least 1 active market currently being tracked by the platform, otherwise 0. A value of 1 is analogous with `listing_status=active`.
          minimum: 0
          maximum: 1
        is_fiat:
          type: integer
          description: 1 if this is a fiat
          minimum: 0
          maximum: 1
        quotes:
          $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Interval_Quotes_array"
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
    Cryptocurrency_Quotes_Historical_-_Interval_Quotes_array:
      type: array
      description: An array of quotes for each interval for this cryptocurrency.
      required:
        - Cryptocurrency Quotes Historical - Interval Quote object
      items:
        $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Interval_Quote_object"
    Cryptocurrency_Quotes_Historical_-_Interval_Quote_object:
      type: object
      description: An object containing details for the current interval quote.
      required:
        - timestamp
        - quote
      properties:
        timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp of when this historical quote was recorded.
        search_interval:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: The interval timestamp for the search period that this historical quote was located against. *This field is only returned if requested through the `aux` request parameter.*
        quote:
          $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Quote_currency_map"
    Cryptocurrency_Quotes_Historical_-_Quote_currency_map:
      type: object
      description: A map of market details for this quote in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Quotes_Historical_-_Currency_Quote_object"
    Cryptocurrency_Quotes_Historical_-_Currency_Quote_object:
      type: object
      description: The market details for the current interval and currency conversion option. The map key being the curency symbol.
      required:
        - price
        - volume_24h
        - market_cap
        - timestamp
      properties:
        price:
          type: number
          description: Price at this interval quote.
        volume_24h:
          type: number
          description: Aggregate 24 hour adjusted volume for all market pairs tracked for this cryptocurrency at the current historical interval.
        market_cap:
          type: number
          description: Number of market pairs available at the current historical interval.
        timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced for this conversion.
        percent_change_1h:
          type: number
          description: 1 hour price change as a percentage, at the time of this quote.
        percent_change_24h:
          type: number
          description: 24 hour price change as a percentage, at the time of this quote.
        percent_change_7d:
          type: number
          description: 7 day price change as a percentage, at the time of this quote.
        percent_change_30d:
          type: number
          description: 30 day price change as a percentage, at the time of this quote.
        circulating_supply:
          type: number
          description: Circulating supply at the time of this quote.
        total_supply:
          type: number
          description: Total supply at the time of this quote.
```
