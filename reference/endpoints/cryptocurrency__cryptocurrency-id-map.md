## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Cryptocurrency ID Map

`GET /v1/cryptocurrency/map`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#cryptocurrency-id-map)

Returns a mapping of all cryptocurrencies to unique CoinMarketCap `id`s. Per our [Best practices](https://coinmarketcap.com/api/documentation/guides/best-practices) we recommend utilizing CMC ID instead of cryptocurrency symbols to securely identify cryptocurrencies with our other endpoints and in your own application logic.  Each cryptocurrency returned includes typical identifiers such as `name`, `symbol`, and `token_address` for flexible mapping to `id`.   
  
  By default this endpoint returns cryptocurrencies that have actively tracked markets on supported exchanges. You may receive a map of all inactive cryptocurrencies by passing `listing_status=inactive`. You may also receive a map of registered cryptocurrency projects that are listed but do not yet meet methodology requirements to have tracked markets via `listing_status=untracked`. Please review our <a target="_blank" href="https://coinmarketcap.com/methodology/">methodology documentation</a> for additional details on listing states. 
    
  Cryptocurrencies returned include `first_historical_data` and `last_historical_data` timestamps to conveniently reference historical date ranges available to query with historical time-series data endpoints. You may also use the `aux` parameter to only include properties you require to slim down the payload if calling this endpoint frequently.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/map`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Mapping data is updated only as needed, every 30 seconds.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/cryptocurrency/map" \
  --data-urlencode "limit=10" \
  --data-urlencode "aux=platform,first_historical_data,last_historical_data,is_active,status" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/map` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.map({
  query: {
    limit: 10,
    aux: "platform,first_historical_data,last_historical_data,is_active,status",
  },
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

result = cmc.cryptocurrency.map(
    limit=10,
    aux="platform,first_historical_data,last_historical_data,is_active,status",
)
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

	result, err := cmc.Cryptocurrency.Map(context.Background(), &coinmarketcap.CryptocurrencyMapParams{
		Limit: coinmarketcap.Int(10),
		Aux:   coinmarketcap.String("platform,first_historical_data,last_historical_data,is_active,status"),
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
path: /v1/cryptocurrency/map
operationId: getV1CryptocurrencyMap
parameters:
  - name: listing_status
    in: query
    required: false
    schema:
      type: string
    description: Only active cryptocurrencies are returned by default. Pass `inactive` to get a list of cryptocurrencies that are no longer active. Pass `untracked` to get a list of cryptocurrencies that are listed but do not yet meet methodology requirements to have tracked markets available. You may pass one or more comma-separated values.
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
        - cmc_rank
        - id
    description: What field to sort the list of cryptocurrencies by.
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: Optionally pass a comma-separated list of cryptocurrency symbols to return CoinMarketCap IDs for. If this option is passed, other options will be ignored.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `platform,first_historical_data,last_historical_data,is_active,status` to include all auxiliary fields.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrency_Map_-_Response_Model"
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
    Cryptocurrency_Map_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_Map_-_Cryptocurrency_Array"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Map_-_Cryptocurrency_Array:
      type: array
      description: Array of cryptocurrency object results.
      items:
        $ref: "#/components/schemas/Cryptocurrency_Map_-_Cryotocurrency_Object"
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
    Cryptocurrency_Map_-_Cryotocurrency_Object:
      type: object
      description: Cryptocurrency object for each result
      required:
        - id
        - rank
        - name
        - symbol
        - slug
      properties:
        id:
          type: integer
          description: The unique cryptocurrency ID for this cryptocurrency.
        rank:
          type: number
          description: The rank of this cryptocurrency.
        name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for this cryptocurrency, always in all caps.
        slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name.
        is_active:
          type: integer
          description: 1 if this cryptocurrency has at least 1 active market currently being tracked by the platform, otherwise 0. A value of 1 is analogous with `listing_status=active`.
          minimum: 0
          maximum: 1
        status:
          type: string
          description: The listing status of the cryptocurrency. *This field is only returned if requested through the `aux` request parameter.*
          enum:
            - active
            - inactive
            - untracked
        first_historical_data:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the date this cryptocurrency was first available on the platform.
        last_historical_data:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this cryptocurrency's market data was updated.
        platform:
          $ref: "#/components/schemas/platform"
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
```
