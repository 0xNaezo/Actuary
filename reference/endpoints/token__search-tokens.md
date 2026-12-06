## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Search tokens

`GET /v1/dex/search`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#search-tokens)

Search for tokens by keyword

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/search`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/search" \
  --data-urlencode "q=pepe" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/search` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.search({
  query: { q: "pepe", limit: 10 },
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

result = cmc.token.search(q="pepe", limit=10)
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

	result, err := cmc.Token.Search(context.Background(), &coinmarketcap.TokenSearchParams{
		Q:     coinmarketcap.String("pepe"),
		Limit: coinmarketcap.Ptr[int32](10),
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
path: /v1/dex/search
operationId: search
parameters:
  - name: q
    in: query
    required: false
    schema:
      type: string
    description: Search keyword
  - name: platform
    in: query
    required: false
    schema:
      type: string
    description: Platform filter
  - name: sort
    in: query
    required: false
    schema:
      type: string
    description: Sort field
  - name: limit
    in: query
    required: false
    schema:
      type: integer
      format: int32
    description: Result limit
  - name: code
    in: query
    required: false
    schema:
      type: string
    description: Code filter
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Search_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Search_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/SearchResponseDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    SearchResponseDTO:
      type: object
      properties:
        total:
          type: integer
          format: int32
        tks:
          type: array
          items:
            $ref: "#/components/schemas/SearchResultDTO"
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
    SearchResultDTO:
      type: object
      properties:
        pltId:
          type: integer
          format: int32
        plt:
          type: string
        plti:
          type: integer
          format: int32
        n:
          type: string
        s:
          type: string
        addr:
          type: string
        pt:
          type: string
        lt:
          type: string
        w:
          type: string
        x:
          type: string
        l:
          type: string
        pu:
          type: string
        pc24h:
          type: number
          format: float
        dec:
          type: integer
          format: int32
        tsup:
          type: string
        fpt:
          type: string
        fpct:
          type: string
        v24h:
          type: number
        fdv:
          type: number
        mc:
          type: number
        liq:
          type: number
        ts:
          type: string
        lf:
          type: integer
          format: int32
        cid:
          type: integer
          format: int32
        bnCid:
          type: string
        ut24h:
          type: string
        ecs:
          type: integer
          format: int32
          description: Binance exclusive code, 1 - exclusive
        ssc:
          type: number
          format: float
          description: Search relevance score
        pin:
          type: string
          description: "Comma-separated pinned types based on sort fields: ido,alpha,trending or null"
```
