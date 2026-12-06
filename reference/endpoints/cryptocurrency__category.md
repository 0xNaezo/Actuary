## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Category

`GET /v1/cryptocurrency/category`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#category)

Returns information about a single coin category available on CoinMarketCap. Includes a paginated list of the cryptocurrency quotes and metadata for the category.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/category`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 15 seconds for cryptocurrency quotes, and every 5 to 15 minutes for category statistics.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/cryptocurrency/category" \
  --data-urlencode "id=6433de7df79a2653906cd680" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/category` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.category({
  query: { id: "6433de7df79a2653906cd680", limit: 10 },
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

result = cmc.cryptocurrency.category(id="6433de7df79a2653906cd680", limit=10)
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

	result, err := cmc.Cryptocurrency.Category(context.Background(), &coinmarketcap.CryptocurrencyCategoryParams{
		ID:    "6433de7df79a2653906cd680",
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
path: /v1/cryptocurrency/category
operationId: getV1CryptocurrencyCategory
parameters:
  - name: id
    in: query
    required: true
    schema:
      type: string
    description: The Category ID. This can be found using the Categories API.
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: Optionally offset the start (1-based index) of the paginated list of coins to return.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Optionally specify the number of coins to return. Use this parameter and the "start" parameter to determine your own pagination size.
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
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Category_-_Response_Model"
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
    Category_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Category_-_Cryptocurrency_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Category_-_Cryptocurrency_object:
      type: object
      description: A results object for each cryptocurrency found in the category.
      required:
        - id
        - avg_price_change
        - market_cap
        - market_cap_change
        - volume
        - volume_change
        - coins
        - last_updated
      properties:
        id:
          type: string
          description: The unique ID of the category
        name:
          type: string
          description: The name of the category
        title:
          type: string
          description: The title of the category
        description:
          type: string
          description: The description of the category
        num_tokens:
          type: integer
        avg_price_change:
          type: number
          description: Average price change of coins within this categry
        market_cap:
          type: number
          description: Market cap of coins within this categry
        market_cap_change:
          type: number
          description: Market cap change of coins within this categry
        volume:
          type: number
          description: Volume of coins within this categry
        volume_change:
          type: number
          description: Volume change of coins within this categry
        coins:
          $ref: "#/components/schemas/Cryptocurrency_-_Results_array"
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this was last updated.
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
    Cryptocurrency_-_Results_array:
      type: array
      description: Array of cryptocurrency objects matching the list options.
      required:
        - Cryptocurrency - Cryptocurrency object
      items:
        $ref: "#/components/schemas/Cryptocurrency_-_Cryptocurrency_object"
    Cryptocurrency_-_Cryptocurrency_object:
      type: object
      description: A cryptocurrency object for every cryptocurrency that matched list options.
      required:
        - id
        - name
        - symbol
        - slug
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
        slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name.
        cmc_rank:
          type:
            - integer
            - "null"
          description: The cryptocurrency's CoinMarketCap rank by market cap.
        num_market_pairs:
          type: integer
          description: The number of active trading pairs available for this cryptocurrency across supported exchanges.
        circulating_supply:
          type: number
          description: The approximate number of coins circulating for this cryptocurrency.
        total_supply:
          type: number
          description: The approximate total amount of coins in existence right now (minus any coins that have been verifiably burned).
        market_cap_by_total_supply:
          type: number
          description: The market cap by total supply. *This field is only returned if requested through the `aux` request parameter.*
        max_supply:
          type:
            - number
            - "null"
          description: The expected maximum limit of coins ever to be available for this cryptocurrency.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this cryptocurrency's market data was updated.
        date_added:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was added to CoinMarketCap.
        tags:
          $ref: "#/components/schemas/tags"
        platform:
          $ref: "#/components/schemas/platform"
        quote:
          $ref: "#/components/schemas/Cryptocurrency_-_Quote_map"
        is_active:
          type: integer
          description: 1 if this cryptocurrency has at least 1 active market currently being tracked by the platform, otherwise 0.
        infinite_supply:
          type: boolean
          description: Whether this cryptocurrency is known to have an infinite supply.
        is_fiat:
          type: integer
          description: 1 if this is a fiat currency, otherwise 0.
        tvl_ratio:
          type:
            - number
            - "null"
          description: Ratio of total value locked to market cap. `null` when TVL is not available.
        self_reported_circulating_supply:
          type:
            - number
            - "null"
          description: The circulating supply reported by the project team. `null` when not reported.
        self_reported_market_cap:
          type:
            - number
            - "null"
          description: The market cap based on the self-reported circulating supply. `null` when not reported.
        minted_market_cap:
          type: number
          description: Market cap calculated from the minted supply, in the requested currency.
    tags:
      type: array
      description: Array of tags associated with this cryptocurrency. Currently only a mineable tag will be returned if the cryptocurrency is mineable. Additional tags will be returned in the future.
      items:
        type: string
    platform:
      type:
        - object
        - "null"
      description: Metadata about the parent cryptocurrency platform this cryptocurrency belongs to if it is a token, otherwise null.
      required:
        - id
        - name
        - symbol
        - slug
        - token_address
      properties:
        id:
          type:
            - integer
            - string
          description: The unique CoinMarketCap ID for the parent platform cryptocurrency.
        name:
          type: string
          description: The name of the parent platform cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for the parent platform cryptocurrency.
        slug:
          type: string
          description: The web URL friendly shorthand version of the parent platform cryptocurrency name.
        token_address:
          type: string
          description: The token address on the parent platform cryptocurrency.
    Cryptocurrency_-_Quote_map:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_-_Quote_object"
    Cryptocurrency_-_Quote_object:
      type: object
      description: A market quote in the currency conversion option.
      required:
        - price
        - volume_24h
        - market_cap
        - percent_change_1h
        - percent_change_24h
        - percent_change_7d
        - last_updated
      properties:
        price:
          type:
            - number
            - "null"
          description: Price in the specified currency for this historical.
        volume_24h:
          type:
            - number
            - "null"
          description: Rolling 24 hour adjusted volume in the specified currency.
        volume_24h_reported:
          type: number
          description: Rolling 24 hour reported volume in the specified currency. *This field is only returned if requested through the `aux` request parameter.*
        volume_7d:
          type: number
          description: Rolling 7 day adjusted volume in the specified currency. *This field is only returned if requested through the `aux` request parameter.*
        volume_7d_reported:
          type: number
          description: Rolling 7 day reported volume in the specified currency. *This field is only returned if requested through the `aux` request parameter.*
        volume_30d:
          type: number
          description: Rolling 30 day adjusted volume in the specified currency. *This field is only returned if requested through the `aux` request parameter.*
        volume_30d_reported:
          type: number
          description: Rolling 30 day reported volume in the specified currency. *This field is only returned if requested through the `aux` request parameter.*
        market_cap:
          type:
            - number
            - "null"
          description: Market cap in the specified currency.
        percent_change_1h:
          type:
            - number
            - "null"
          description: 1 hour change in the specified currency.
        percent_change_24h:
          type:
            - number
            - "null"
          description: 24 hour change in the specified currency.
        percent_change_7d:
          type:
            - number
            - "null"
          description: 7 day change in the specified currency.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced.
        cex_volume_24h:
          type: number
          description: 24 hour trading volume from centralized exchanges in the requested currency.
        dex_volume_24h:
          type: number
          description: 24 hour trading volume from decentralized exchanges in the requested currency.
        volume_change_24h:
          type:
            - number
            - "null"
          description: 24 hour change in trading volume, as a percentage.
        percent_change_30d:
          type:
            - number
            - "null"
          description: 30 day price change as a percentage.
        percent_change_60d:
          type:
            - number
            - "null"
          description: 60 day price change as a percentage.
        percent_change_90d:
          type:
            - number
            - "null"
          description: 90 day price change as a percentage.
        market_cap_dominance:
          type:
            - number
            - "null"
          description: This cryptocurrency's share of the total cryptocurrency market cap, as a percentage.
        fully_diluted_market_cap:
          type:
            - number
            - "null"
          description: Fully diluted market cap in the requested currency.
        tvl:
          type:
            - number
            - "null"
          description: Total value locked in the requested currency. `null` when TVL is not available.
```
