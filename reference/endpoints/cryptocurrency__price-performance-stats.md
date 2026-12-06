## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Price Performance Stats

`GET /v2/cryptocurrency/price-performance-stats/latest`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#price-performance-stats)

Returns price performance statistics for one or more cryptocurrencies including launch price ROI and all-time high / all-time low. Stats are returned for an `all_time` period by default. UTC `yesterday` and a number of *rolling time periods* may be requested using the `time_period` parameter. Utilize the `convert` parameter to translate values into multiple fiats or cryptocurrencies using historical rates.

**Please note**: This documentation relates to our updated V2 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

**Cache / Update frequency:** Every 60 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up) and 1 call credit per `convert` option beyond the first.  
  
***NOTE:** You may also use `/cryptocurrency/ohlcv/historical` for traditional OHLCV data at historical daily and hourly intervals. You may also use `/v1/cryptocurrency/ohlcv/latest` for OHLCV data for the current UTC day.*

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/cryptocurrency/price-performance-stats/latest" \
  --data-urlencode "id=1" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.priceperformancestatsLatest({
  query: { id: "1" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.priceperformancestats_latest(id="1")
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

	result, err := cmc.Cryptocurrency.PriceperformancestatsLatest(context.Background(), &coinmarketcap.CryptocurrencyPriceperformancestatsLatestParams{
		ID: coinmarketcap.String("1"),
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
path: /v2/cryptocurrency/price-performance-stats/latest
operationId: getV2CryptocurrencyPriceperformancestatsLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated cryptocurrency CoinMarketCap IDs. Example: 1,2"
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a comma-separated list of cryptocurrency slugs. Example: "bitcoin,ethereum"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one or more comma-separated cryptocurrency symbols. Example: "BTC,ETH". At least one "id" *or* "slug" *or* "symbol" is required for this request.'
  - name: time_period
    in: query
    required: false
    schema:
      type: string
    description: "Specify one or more comma-delimited time periods to return stats for. `all_time` is the default. Pass `all_time,yesterday,24h,7d,30d,90d,365d` to return all supported time periods. All rolling periods have a rolling close time of the current request time. For example `24h` would have a close time of now and an open time of 24 hours before now. *Please note: `yesterday` is a UTC period and currently does not currently support `high` and `low` timestamps.*"
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. A list of supported fiat options can be found [here](https://coinmarketcap.com/api/documentation/guides/standards-and-conventions). Each conversion is returned in its own "quote" object.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when `convert` is used."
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
        $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Response_Model"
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
    Cryptocurrency_Price_Performance_Stats_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Cryptocurrency_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Price_Performance_Stats_Latest_-_Cryptocurrency_Results_map:
      type: object
      description: An object map of cryptocurrency objects by ID, slug, or symbol (as used in query parameters).
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Cryptocurrency_object"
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
    Cryptocurrency_Price_Performance_Stats_Latest_-_Cryptocurrency_object:
      type: object
      description: A cryptocurrency object for each requested.
      required:
        - id
        - name
        - symbol
        - slug
        - last_updated
        - periods
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for this cryptocurrency.
        name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for this cryptocurrency.
        slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this cryptocurrency's market data was updated.
        periods:
          $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Period_object_map"
    Cryptocurrency_Price_Performance_Stats_Latest_-_Period_object_map:
      type: object
      description: An object map of time periods by period requested.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Period_object"
    Cryptocurrency_Price_Performance_Stats_Latest_-_Period_object:
      type: object
      description: A time period data object. `all_time` is the default.
      required:
        - open_timestamp
        - high_timestamp
        - low_timestamp
        - close_timestamp
        - quote
      properties:
        open_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the start of this time period. Please note that this is a rolling period back from current time for time periods outside of `yesterday`.
        high_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: "Timestamp (ISO 8601) of when this cryptocurrency achieved it's highest USD price during the requested time period. *Note: The `yesterday` period currently doesn't support this field and will return `null`.*"
        low_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: "Timestamp (ISO 8601) of when this cryptocurrency achieved it's lowest USD price during the requested time period. *Note: The `yesterday` period currently doesn't support this field and will return `null`.*"
        close_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the end of this time period. Please note that this is a rolling period back from current time for time periods outside of `yesterday`.
        quote:
          $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Quote_map"
    Cryptocurrency_Price_Performance_Stats_Latest_-_Quote_map:
      type: object
      description: An object map of time period quotes for each convert option requested. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Price_Performance_Stats_Latest_-_Quote_object"
    Cryptocurrency_Price_Performance_Stats_Latest_-_Quote_object:
      type: object
      description: A time period quote in the currency conversion option.
      required:
        - open
        - open_timestamp
        - high
        - high_timestamp
        - low
        - low_timestamp
        - close
        - close_timestamp
        - percent_change
        - price_change
      properties:
        open:
          type: number
          description: Cryptocurrency price at the start of the requested time period historically converted into units of the convert currency.
        open_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the closest convert currency reference price used during `open` price conversion.
        high:
          type: number
          description: Highest USD price achieved within the requested time period historically converted into units of the convert currency.
        high_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the closest convert currency reference price used during `high` price conversion. *For `yesterday` UTC close will be used.*
        low:
          type: number
          description: Lowest USD price achieved within the requested time period historically converted into units of the convert currency.
        low_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the closest convert currency reference price used during `low` price conversion. *For `yesterday` UTC close will be used.*
        close:
          type: number
          description: Cryptocurrency price at the end of the requested time period historically converted into units of the convert currency.
        close_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the closest convert currency reference price used during `close` price conversion.
        percent_change:
          type: number
          description: The approximate percentage change (ROI) if purchased at the start of the time period. This is the time of launch or earliest known price for the `all_time` period. This value includes historical change in market rate for the specified convert currency.
        price_change:
          type: number
          description: The actual price change between the start of the time period and end. This is the time of launch or earliest known price for the `all_time` period. This value includes historical change in market rate for the specified convert currency.
```
