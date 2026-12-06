## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get token price

`GET /v1/dex/token/price`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-token-price)

Get current price for a specific token

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/token/price`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/token/price" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "address=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/token/price` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.price({
  query: {
    platform: "ethereum",
    address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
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

result = cmc.token.price(
    platform="ethereum",
    address="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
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

	result, err := cmc.Token.Price(context.Background(), &coinmarketcap.TokenPriceParams{
		Platform: coinmarketcap.String("ethereum"),
		Address:  coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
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
path: /v1/dex/token/price
operationId: getTokenPrice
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
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Token_Price_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Token_Price_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/TokenPriceDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    TokenPriceDTO:
      type: object
      description: Token price information
      properties:
        pid:
          type: integer
          format: int32
          description: Platform ID
        pdex:
          type: string
          description: Platform dexer name
        pcid:
          type: integer
          format: int32
          description: Platform crypto ID
        a:
          type: string
          description: Token address
        n:
          type: string
          description: Token name
        sym:
          type: string
          description: Token symbol
        lg:
          type: string
          description: Logo URL
        p:
          type: number
          description: Current price (USD)
        pc1h:
          type: number
          description: Price change in last 1 hour (percentage)
        pc24h:
          type: number
          description: Price change in last 24 hours (percentage)
        pc7d:
          type: number
          description: Price change in last 7 days (percentage)
        v24h:
          type: number
          description: 24-hour trading volume (USD)
        l:
          type: number
          description: Liquidity (USD)
        ts:
          type: string
          description: Timestamp of price data
        mc:
          type: number
          description: Market cap
        fpt:
          type: string
          description: Timestamp (Unix milliseconds) of the first time this token had a price.
        fpct:
          type: string
          description: Timestamp (Unix milliseconds) when the first pool for this token was created.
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
```
