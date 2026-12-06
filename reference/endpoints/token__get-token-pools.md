## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get token pools

`GET /v1/dex/token/pools`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-token-pools)

Get all pools for a specific token

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/token/pools`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/token/pools" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "address=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  --data-urlencode "size=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/token/pools` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.pools({
  query: {
    platform: "ethereum",
    address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    size: 10,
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

result = cmc.token.pools(
    platform="ethereum",
    address="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    size=10,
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

	result, err := cmc.Token.Pools(context.Background(), &coinmarketcap.TokenPoolsParams{
		Platform: coinmarketcap.String("ethereum"),
		Address:  coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
		Size:     coinmarketcap.Ptr[int32](10),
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
path: /v1/dex/token/pools
operationId: getTokenPools
parameters:
  - name: platform
    in: query
    required: false
    schema:
      type: string
    description: Platform name
  - name: address
    in: query
    required: false
    schema:
      type: string
    description: Token address
  - name: size
    in: query
    required: false
    schema:
      type: integer
      format: int32
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Token_Pools_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Token_Pools_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/TokenTopPoolDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    TokenTopPoolDTO:
      type: object
      description: Token's top pool information
      properties:
        addr:
          type: string
          description: Pool address
        v24:
          type: string
          description: 24-hour trading volume
        pubAt:
          type: string
          description: Publish timestamp
        t0:
          $ref: "#/components/schemas/Token"
        t1:
          $ref: "#/components/schemas/Token"
        bidx:
          type: integer
          format: int32
          description: Index of the base token in the pool (0 or 1)
        exid:
          type: integer
          format: int32
          description: Exchange ID
        exn:
          type: string
          description: Exchange name
        liqUsd:
          type: string
          description: Liquidity in USD
        fa:
          type: string
          description: Factory address
        lr:
          type: string
          description: Locked rate
        br:
          type: string
          description: Burned rate
        top:
          type: boolean
          description: Is top pool
        mi:
          type: boolean
          description: Is meme inner pool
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
    Token:
      type: object
      description: Basic token info in the pool
      properties:
        addr:
          type: string
          description: Token address
        lg:
          type: string
          description: Token logo URL
        n:
          type: string
          description: Token name
        sym:
          type: string
          description: Token symbol
        liq:
          type: string
          description: Liquidity in native unit
        liqUsd:
          type: string
          description: Liquidity in USD
```
