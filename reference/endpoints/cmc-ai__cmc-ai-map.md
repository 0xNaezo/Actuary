## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# CMC AI Map

`GET /v5/cmc-ai/coins/map`

[Back to CMC AI endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai#cmc-ai-map)

Returns the cryptocurrencies for which CMC AI currently writes Coin Detail Page content. Call this before [/v5/cmc-ai/coins/latest](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai#coin-insights-latest) when you need to know which coins are covered, and which of those currently have an empty `insights[]`. No answer bodies are returned here.

Current coverage is the top 100 cryptocurrencies by market cap. The set rotates as the ranking changes. All filters are optional. A filter that matches a coin we do not cover is not an error. That coin is simply absent from `data.coins[]`, and `total_size` reflects the matched count. A param-less call returns the full supported set.

- ~~Basic~~
- ~~Builder~~
- ~~Startup~~
- ~~Growth~~
- ~~Professional~~
- Enterprise

**Cache / Update frequency:** Responses may be up to 1 minute old.  
**Plan credit use:** 1 call credit per request. Repeat calls that return the same content are not charged.  
**CMC equivalent page:** No equivalent, API only.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/cmc-ai/coins/map" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cmcAi.coinsMap({
  query: { limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cmc_ai.coins_map(limit=10)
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

	result, err := cmc.CmcAi.CoinsMap(context.Background(), &coinmarketcap.CmcAiCoinsMapParams{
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
path: /v5/cmc-ai/coins/map
operationId: getV5CmcAiCoinsMap
parameters:
  - name: crypto_id
    in: query
    required: false
    schema:
      type: string
    description: "One or more comma-separated CoinMarketCap cryptocurrency IDs. Example: `1,1027`. Mutually exclusive with `slug` and `symbol`."
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass comma-separated cryptocurrency slugs. Example: `bitcoin,ethereum`. Mutually exclusive with `crypto_id` and `symbol`."
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: "Alternatively pass comma-separated cryptocurrency symbols. Example: `BTC,ETH`. Mutually exclusive with `crypto_id` and `slug`."
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - cmc_rank
        - crypto_id
        - name
    description: Field used to sort the list. One of `cmc_rank`, `crypto_id`, `name`. Default `cmc_rank`.
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: 1-based offset of the paginated list to return.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Number of results to return. Use with `start` to page through the list. Default 100, max 250.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/CMC_AI_Coins_Map_-_Response_Model"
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
    CMC_AI_Coins_Map_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/CMC_AI_Coins_Map_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    CMC_AI_Coins_Map_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        coins:
          type: array
          description: Supported cryptocurrencies. Never a bare array at `data`.
          items:
            $ref: "#/components/schemas/CMC_AI_Coverage_Coin_object"
        total_size:
          type: integer
          description: Total supported cryptocurrencies across all pages. Placed after the `coins[]` array.
        has_more:
          type: boolean
          description: "`true` if more records exist beyond this page, else `false`. Placed after the `coins[]` array."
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
    CMC_AI_Coverage_Coin_object:
      type: object
      description: A cryptocurrency currently in the CMC AI coverage set, without answer bodies.
      required:
        - crypto_id
        - name
        - symbol
        - slug
        - url
        - available_question_keys
        - num_insights
        - last_generated_at
      properties:
        crypto_id:
          type: integer
          description: CoinMarketCap cryptocurrency ID. Integer, not a string.
        name:
          type: string
          description: Cryptocurrency name.
        symbol:
          type: string
          description: Cryptocurrency symbol.
        slug:
          type: string
          description: URL-friendly lowercase slug.
        url:
          type: string
          description: Coin Detail Page URL.
        available_question_keys:
          type: array
          description: Fixed-question keys that currently have content for this cryptocurrency. May be empty.
          items:
            type: string
            enum:
              - price_up
              - price_down
              - future_price
              - sentiment
              - latest_news
              - overview
              - roadmap
              - codebase
        num_insights:
          type: integer
          description: Insights currently available for this cryptocurrency, across all types.
        last_generated_at:
          type:
            - string
            - "null"
          format: date-time
          description: ISO 8601 UTC time of the most recent generation. `null` if nothing has been generated yet.
```
