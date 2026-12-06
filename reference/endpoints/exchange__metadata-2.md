## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Metadata

`GET /v1/exchange/info`

[Back to Exchange endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange#metadata-2)

Returns all static metadata for one or more exchanges. This information includes details like launch date, logo, official website URL, social links, and market fee documentation URL.

**Cache / Update frequency:** Static data is updated only as needed, every 30 seconds.  
**Plan credit use:** 1 call credit per 250 exchanges returned (rounded up).

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/exchange/info" \
  --data-urlencode "id=270" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.exchange.info({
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

result = cmc.exchange.info(id="270")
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

	result, err := cmc.Exchange.Info(context.Background(), &coinmarketcap.ExchangeInfoParams{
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
path: /v1/exchange/info
operationId: getV1ExchangeInfo
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'One or more comma-separated CoinMarketCap cryptocurrency exchange ids. Example: "1,2"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively, one or more comma-separated exchange names in URL friendly shorthand "slug" format (all lowercase, spaces replaced with hyphens). Example: "binance,gdax". At least one "id" *or* "slug" is required.'
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `urls,logo,description,date_launched,notice,status` to include all auxiliary fields.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Exchanges_Info_-_Response_Model"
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
    Exchanges_Info_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Exchanges_Info_-_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Exchanges_Info_-_Results_map:
      type: object
      description: Results of your query returned as an object map.
      additionalProperties:
        $ref: "#/components/schemas/Exchanges_Info_-_Exchange_Info_object"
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
    Exchanges_Info_-_Exchange_Info_object:
      type: object
      description: A results object for each exchange requested. The map key being the id or slug used in the request.
      required:
        - id
        - name
        - slug
        - logo
        - description
        - date_launched
        - notice
        - urls
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for this exchange.
        name:
          type: string
          description: The name of this exchange.
        slug:
          type: string
          description: The web URL friendly shorthand version of the exchange name.
        logo:
          type: string
          description: 'Link to a CoinMarketCap hosted logo png for this exchange. 64px is default size returned. Replace "64x64" in the image path with these alternative sizes: 16, 32, 64, 128, 200'
        description:
          type: string
          description: A CoinMarketCap supplied brief description of this cryptocurrency exchange. This field will return null if a description is not available.
        date_launched:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the launch date for this exchange.
        notice:
          type:
            - string
            - "null"
          description: A [Markdown](https://commonmark.org/help/) formatted message outlining a condition that is impacting the availability of the exchange's market data or the secure use of the exchange, otherwise null. This may include a maintenance event on the exchange's end or CoinMarketCap's end, an alert about reported issues with withdrawls from this exchange, or another condition that may be impacting the exchange and it's markets. If present, this notice is also displayed in an alert banner at the top of the exchange's page on coinmarketcap.com.
        weekly_visits:
          type: number
          description: The number of weekly visitors.
        spot_volume_usd:
          type: number
          description: Reported all time spot volume in the specified currency.
        urls:
          $ref: "#/components/schemas/Exchanges_Info_-_URLs_object"
        countries:
          type: array
          description: Countries this exchange operates in. `GLOBAL` means no specific country.
          items:
            type: string
        fiats:
          type: array
          description: Fiat currencies accepted by this exchange.
          items:
            type: string
        maker_fee:
          type: number
          description: Maker fee charged by this exchange, as a percentage.
        taker_fee:
          type: number
          description: Taker fee charged by this exchange, as a percentage.
        spot_volume_last_updated:
          type: string
          format: date-time
          description: Timestamp (ISO 8601) of the last update to `spot_volume_usd`.
        is_redistributable:
          type: integer
          description: 1 if this exchange's data can be redistributed, otherwise 0.
        on_ramp_direct_deposit:
          type: string
          description: Comma-separated fiat currencies you can deposit directly (for example by bank transfer).
        on_ramp_card_visa_mastercard:
          type: string
          description: Comma-separated fiat currencies you can use to buy crypto with a Visa or Mastercard card.
        on_ramp_google_apple_pay:
          type: string
          description: Comma-separated fiat currencies you can use to buy crypto with Google Pay or Apple Pay.
        on_ramp_third_party:
          type: string
          description: Comma-separated fiat currencies you can use to buy crypto through third-party payment providers.
        on_ramp_p2p:
          type: string
          description: Comma-separated fiat currencies you can use to buy crypto through peer-to-peer trading.
        off_ramp_direct_withdrawal:
          type: string
          description: Comma-separated fiat currencies you can withdraw directly (for example by bank transfer).
        off_ramp_p2p:
          type: string
          description: Comma-separated fiat currencies you can sell crypto for through peer-to-peer trading.
    Exchanges_Info_-_URLs_object:
      type: object
      description: An object containing various resource URLs for this exchange.
      required:
        - website
        - blog
        - chat
        - fee
        - twitter
      properties:
        website:
          $ref: "#/components/schemas/website_1"
        blog:
          $ref: "#/components/schemas/blog"
        chat:
          $ref: "#/components/schemas/chat_1"
        fee:
          $ref: "#/components/schemas/fee"
        twitter:
          $ref: "#/components/schemas/twitter_1"
        actual:
          type: array
          description: Links to the exchange's main trading website.
          items:
            type: string
        register:
          type: array
          description: Links to the exchange's sign-up page.
          items:
            type: string
    website_1:
      type: array
      description: Official website URLs.
      items:
        type: string
    blog:
      type: array
      description: Official blog URLs.
      items:
        type: string
    chat_1:
      type: array
      description: Official chat URLs.
      items:
        type: string
    fee:
      type: array
      description: Official web URLs covering exchange fees.
      items:
        type: string
    twitter_1:
      type: array
      description: Official twitter profile URLs.
      items:
        type: string
```
