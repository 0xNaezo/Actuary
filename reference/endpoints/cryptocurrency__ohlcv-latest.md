## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# OHLCV Latest

`GET /v2/cryptocurrency/ohlcv/latest`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#ohlcv-latest)

Returns the latest OHLCV (Open, High, Low, Close, Volume) market values for one or more cryptocurrencies for the current UTC day. Since the current UTC day is still active these values are updated frequently. You can find the final calculated OHLCV values for the last completed UTC day along with all historic days using /cryptocurrency/ohlcv/historical. 

**Please note**: This documentation relates to our updated V2 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/cryptocurrency/ohlcv/latest" \
  --data-urlencode "id=1,1027" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.ohlcvLatest({
  query: { id: "1,1027" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.ohlcv_latest(id="1,1027")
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

	result, err := cmc.Cryptocurrency.OhlcvLatest(context.Background(), &coinmarketcap.CryptocurrencyOhlcvLatestParams{
		ID: coinmarketcap.String("1,1027"),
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
path: /v2/cryptocurrency/ohlcv/latest
operationId: getV2CryptocurrencyOhlcvLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated cryptocurrency CoinMarketCap IDs. Example: 1,2"
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one or more comma-separated cryptocurrency symbols. Example: "BTC,ETH". At least one "id" *or* "symbol" is required.'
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
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: boolean
    description: Pass `true` to relax request validation rules. When requesting records on multiple cryptocurrencies an error is returned if any invalid cryptocurrencies are requested or a cryptocurrency does not have matching records in the requested timeframe. If set to true, invalid lookups will be skipped allowing valid cryptocurrencies to still be returned.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrency_OHLCV_Latest_-_Response_Model"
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
    Cryptocurrency_OHLCV_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_OHLCV_Latest_-_Cryptocurrency_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_OHLCV_Latest_-_Cryptocurrency_Results_map:
      type: object
      description: A map of cryptocurrency objects by ID or symbol (as passed in query parameters).
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_OHLCV_Latest_-_Cryptocurrency_object"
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
    Cryptocurrency_OHLCV_Latest_-_Cryptocurrency_object:
      type: object
      description: A cryptocurrency object for each requested.
      required:
        - id
        - name
        - symbol
        - last_updated
        - time_open
        - time_high
        - time_low
        - time_close
        - quote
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
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the lastest market value record included to generate the latest active day OHLCV values.
        time_open:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the start of this OHLCV period.
        time_high:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the high of this OHLCV period.
        time_low:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the low of this OHLCV period.
        time_close:
          type:
            - string
            - "null"
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the end of this OHLCV period. Always `null` as the current day is incomplete. See `last_updated` for the last UTC time included in the current OHLCV calculation.
        quote:
          $ref: "#/components/schemas/Cryptocurrency_OHLCV_Latest_-_Quote_map"
    Cryptocurrency_OHLCV_Latest_-_Quote_map:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_OHLCV_Latest_-_Quote_object"
    Cryptocurrency_OHLCV_Latest_-_Quote_object:
      type: object
      description: A market quote in each currency conversion option.
      required:
        - open
        - high
        - low
        - close
        - volume
        - last_updated
      properties:
        open:
          type: number
          description: Price from first datapoint of today in UTC time for the convert option requested.
        high:
          type: number
          description: Highest price so far today in UTC time for the convert option requested.
        low:
          type: number
          description: Lowest price today in UTC time for the convert option requested.
        close:
          type: number
          description: Latest price today in UTC time for the convert option requested. This is not the final price during close as the current day period is not over.
        volume:
          type: number
          description: Aggregate 24 hour adjusted volume for the convert option requested. Please note, this is a rolling 24 hours back from the current time.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was last updated when referenced for this conversion.
```
