## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Price Conversion v2

`GET /v2/tools/price-conversion`

[Back to Tools endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/tools.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/tools#price-conversion-v2)

Convert an amount of one cryptocurrency or fiat currency into one or more different currencies utilizing the latest market rate for each currency. You may optionally pass a historical timestamp as `time` to convert values based on historical rates (as your API plan supports). 
  
  **Please note**: This documentation relates to our updated V2 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

**Technical Notes**
- Latest market rate conversions are accurate to 1 minute of specificity. Historical conversions are accurate to 1 minute of specificity outside of non-USD fiat conversions which have 5 minute specificity. 
- You may reference a current list of all supported cryptocurrencies via the [cryptocurrency/map](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#cryptocurrency-id-map) endpoint. This endpoint also returns the supported date ranges for historical conversions via the `first_historical_data` and `last_historical_data` properties.   
- Conversions are supported in 93 different fiat currencies and 4 precious metals [as outlined here](https://coinmarketcap.com/api/documentation/guides/standards-and-conventions). Historical fiat conversions are supported as far back as 2013-04-28.
- A `last_updated` timestamp is included for both your source currency and each conversion currency. This is the timestamp of the closest market rate record referenced for each currency during the conversion.

- Basic (Latest market price conversions)
- Builder (Latest market price conversions + 1 month historical)
- Startup (Latest market price conversions + 1 month historical)
- Growth (Latest market price conversions + 3 months historical)
- Professional (Latest market price conversions + 12 months historical)
- Enterprise (Latest market price conversions + up to 6 years historical)

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v2/tools/price-conversion`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 60 seconds for the lastest cryptocurrency and fiat currency rates.    
**Plan credit use:** 1 call credit per call and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/tools/price-conversion" \
  --data-urlencode "amount=1" \
  --data-urlencode "id=1" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v2/tools/price-conversion` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.tools.priceconversion({
  query: { amount: 1, id: "1" },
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

result = cmc.tools.priceconversion(amount=1, id="1")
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

	result, err := cmc.Tools.Priceconversion(context.Background(), &coinmarketcap.ToolsPriceconversionParams{
		Amount: 1,
		ID:     coinmarketcap.String("1"),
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
path: /v2/tools/price-conversion
operationId: getV2ToolsPriceconversion
parameters:
  - name: amount
    in: query
    required: true
    schema:
      type: number
    description: "An amount of currency to convert. Example: 10.43"
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'The CoinMarketCap currency ID of the base cryptocurrency or fiat to convert from. Example: "1"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively the currency symbol of the base cryptocurrency or fiat to convert from. Example: "BTC". One "id" *or* "symbol" is required. Please note that starting in the v2 endpoint, due to the fact that a symbol is not unique, if you request by symbol each quote response will contain an array of objects containing all of the coins that use each requested symbol. The v1 endpoint will still return a single object, the highest ranked coin using that symbol.'
  - name: time
    in: query
    required: false
    schema:
      type: string
    description: Optional timestamp (Unix or ISO 8601) to reference historical pricing during conversion. If not passed, the current time will be used. If passed, we'll reference the closest historic values available for this conversion.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Pass up to 120 comma-separated fiat or cryptocurrency symbols to convert the source amount to.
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
        $ref: "#/components/schemas/Tools_Price_Conversion_-_Response_Model"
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
    Tools_Price_Conversion_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Tools_Price_Conversion_-_Results_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Tools_Price_Conversion_-_Results_Object:
      type: object
      description: Results object for your API call.
      required:
        - id
        - name
        - symbol
        - amount
        - last_updated
        - quote
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for your base currency.
        name:
          type: string
          description: The name of your base currency.
        symbol:
          type: string
          description: The symbol for your base currency.
        amount:
          type: number
          description: Amount of base currency to convert from.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the referenced market value of the base currency was recorded.
        quote:
          $ref: "#/components/schemas/Tools_Price_Conversion_-_Quotes_map._Please_note_this_will_be_wrapped_in_an_array_if_you_request_by_symbol_using_the_v2_endpoint."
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
    Tools_Price_Conversion_-_Quotes_map._Please_note_this_will_be_wrapped_in_an_array_if_you_request_by_symbol_using_the_v2_endpoint.:
      type: object
      description: An object map of price conversions.
      additionalProperties:
        $ref: "#/components/schemas/Tools_Price_Conversion_-_Quote_object"
    Tools_Price_Conversion_-_Quote_object:
      type: object
      description: A quote object for each conversion requested. The map key being the id/symbol used in the request.
      required:
        - price
        - last_updated
      properties:
        price:
          type: number
          description: Converted price in terms of the quoted currency and historic time (if supplied).
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the destination currency's market value was recorded.
```
