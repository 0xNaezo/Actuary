## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Listings Historical

`GET /v1/cryptocurrency/listings/historical`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#listings-historical)

Returns a ranked and sorted list of all cryptocurrencies for a historical UTC date.  

**Technical Notes**
- This endpoint is identical in format to our `/cryptocurrency/listings/latest` endpoint but is used to retrieve historical daily ranking snapshots from the end of each UTC day.  
- Daily snapshots reflect market data at the end of each UTC day and may be requested as far back as 2013-04-28 (as supported by your plan's historical limits).  
- The required "date" parameter can be passed as a Unix timestamp or ISO 8601 date but only the date portion of the timestamp will be referenced. It is recommended to send an ISO date format like "2019-10-10" without time.
- This endpoint is for retrieving paginated and sorted lists of all currencies. If you require historical market data on specific cryptocurrencies you should use `/cryptocurrency/quotes/historical`.
   

Cryptocurrencies are listed by cmc_rank by default. You may optionally sort against any of the following:  
**cmc_rank**: CoinMarketCap's market cap rank as outlined in [our methodology](https://coinmarketcap.com/methodology/).  
**name**: The cryptocurrency name.  
**symbol**: The cryptocurrency symbol.  
**market_cap**: market cap (latest trade price x circulating supply).  
**price**: latest average trade price across markets.  
**circulating_supply**: approximate number of coins currently in circulation.  
**total_supply**: approximate total amount of coins in existence right now (minus any coins that have been verifiably burned).  
**max_supply**: our best approximation of the maximum amount of coins that will ever exist in the lifetime of the currency.  
**num_market_pairs**: number of market pairs across all exchanges trading each currency.  
**volume_24h**: 24 hour trading volume for each currency.  
**percent_change_1h**: 1 hour trading price percentage change for each currency.  
**percent_change_24h**: 24 hour trading price percentage change for each currency.  
**percent_change_7d**: 7 day trading price percentage change for each currency.

- Basic (1 year)
- Builder (3 years)
- Startup (from 2013)
- Growth (from 2013)
- Professional (from 2013)
- Enterprise (from 2013)

**Cache / Update frequency:** The last completed UTC day is available 30 minutes after midnight on the next UTC day.  
**Plan credit use:** 1 call credit per 100 cryptocurrencies returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/historical" \
  --data-urlencode "date=2025-01-01" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.listingsHistorical({
  query: { date: "2025-01-01", limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.listings_historical(date="2025-01-01", limit=10)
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

	result, err := cmc.Cryptocurrency.ListingsHistorical(context.Background(), &coinmarketcap.CryptocurrencyListingsHistoricalParams{
		Date:  "2025-01-01",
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
path: /v1/cryptocurrency/listings/historical
operationId: getV1CryptocurrencyListingsHistorical
parameters:
  - name: date
    in: query
    required: true
    schema:
      type: string
    description: date (Unix or ISO 8601) to reference day of snapshot.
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
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - cmc_rank
        - name
        - symbol
        - market_cap
        - price
        - circulating_supply
        - total_supply
        - max_supply
        - num_market_pairs
        - volume_24h
        - percent_change_1h
        - percent_change_24h
        - percent_change_7d
    description: What field to sort the list of cryptocurrencies by.
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: The direction in which to order cryptocurrencies against the specified sort.
  - name: cryptocurrency_type
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - coins
        - tokens
    description: The type of cryptocurrency to include.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `platform,tags,date_added,circulating_supply,total_supply,max_supply,cmc_rank,num_market_pairs` to include all auxiliary fields.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrency_Listings_Latest_-_Response_Model"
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
    Cryptocurrency_Listings_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_Listings_Latest_-_Results_array"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Listings_Latest_-_Results_array:
      type: array
      description: Array of cryptocurrency objects matching the list options.
      required:
        - Cryptocurrency Listings Latest - Cryptocurrency object
      items:
        $ref: "#/components/schemas/Cryptocurrency_Listings_Latest_-_Cryptocurrency_object"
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
    Cryptocurrency_Listings_Latest_-_Cryptocurrency_object:
      type: object
      description: A cryptocurrency object for every cryptocurrency that matched list options.
      required:
        - id
        - name
        - symbol
        - slug
        - cmc_rank
        - circulating_supply
        - total_supply
        - last_updated
        - date_added
        - tags
        - platform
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
          type: integer
          description: The cryptocurrency's historic CoinMarketCap rank at the end of the requested UTC day.
        num_market_pairs:
          type: integer
          description: The number of active trading pairs available for this cryptocurrency across supported exchanges.
        circulating_supply:
          type: number
          description: The approximate number of coins circulating for this cryptocurrency at the end of the requested UTC day.
        total_supply:
          type: number
          description: The approximate total amount of coins in existence right now (minus any coins that have been verifiably burned) at the end of the requested UTC day.
        max_supply:
          type: number
          description: The expected maximum limit of coins ever to be available for this cryptocurrency.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency's market data was referenced for this UTC date snapshot. This is always the last update available during the UTC date requested.
        date_added:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was added to CoinMarketCap.
        tags:
          $ref: "#/components/schemas/tags"
        platform:
          $ref: "#/components/schemas/platform"
        quote:
          $ref: "#/components/schemas/Cryptocurrency_Listings_Latest_-_Quote_map"
        infinite_supply:
          type: boolean
          description: Whether this cryptocurrency is known to have an infinite supply.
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
        tvl_ratio:
          type:
            - number
            - "null"
          description: Ratio of total value locked to market cap. `null` when TVL is not available.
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
    Cryptocurrency_Listings_Latest_-_Quote_map:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Listings_Latest_-_Quote_object"
    Cryptocurrency_Listings_Latest_-_Quote_object:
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
          type: number
          description: Price in the specified currency at the end of the requested UTC day.
        volume_24h:
          type: number
          description: 24 hour adjusted volume in the specified currency at the end of the requested UTC day.
        market_cap:
          type: number
          description: Market cap in the specified currency at the end of the requested UTC day.
        percent_change_1h:
          type: number
          description: 1 hour change in the specified currency at the end of the requested UTC day.
        percent_change_24h:
          type: number
          description: 24 hour change in the specified currency at the end of the requested UTC day.
        percent_change_7d:
          type: number
          description: 7 day change in the specified currency at the end of the requested UTC day.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced.
```
