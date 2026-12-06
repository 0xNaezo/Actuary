## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get swap list

`GET /v1/dex/tokens/transactions`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-swap-list)

Get swap/trade history for a token

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/tokens/transactions`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/tokens/transactions" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "address=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/tokens/transactions` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.swapList({
  query: {
    platform: "ethereum",
    address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    limit: 10,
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

result = cmc.token.swap_list(
    platform="ethereum",
    address="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    limit=10,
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

	result, err := cmc.Token.SwapList(context.Background(), &coinmarketcap.TokenSwapListParams{
		Platform: coinmarketcap.String("ethereum"),
		Address:  coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
		Limit:    coinmarketcap.Ptr[int32](10),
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
path: /v1/dex/tokens/transactions
operationId: getSwapList
parameters:
  - name: platform
    in: query
    required: false
    schema:
      type: string
    description: Blockchain platform name (bsc/sol/etc)
  - name: address
    in: query
    required: false
    schema:
      type: string
    description: Token contract address
  - name: type
    in: query
    required: false
    schema:
      type: integer
      format: int32
    description: Transaction type (0 for buy, 1 for sell)
  - name: types
    in: query
    required: false
    schema:
      type: array
      items:
        type: string
    description: "Transaction types filter, supports: buy, sell, open, close, add, reduce"
  - name: maker
    in: query
    required: false
    schema:
      type: string
    description: Maker address, support comma separated list
  - name: sortBy
    in: query
    required: false
    schema:
      type: string
    description: Field to sort by (currently only supports 'time')
  - name: sortType
    in: query
    required: false
    schema:
      type: string
    description: Sort direction ('asc' or 'desc', default is 'desc')
  - name: startTime
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: Start timestamp (inclusive)
  - name: endTime
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: End timestamp (inclusive)
  - name: minVolume
    in: query
    required: false
    schema:
      type: number
    description: Minimum volume (inclusive)
  - name: maxVolume
    in: query
    required: false
    schema:
      type: number
    description: Maximum volume (inclusive)
  - name: lastId
    in: query
    required: false
    schema:
      type: string
    description: "Cursor for pagination, format: ts_txHash_logId"
  - name: limit
    in: query
    required: false
    schema:
      type: integer
      format: int32
    description: Result limit
  - name: version
    in: query
    required: false
    schema:
      type: string
    description: Version
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Tokens_Transactions_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Tokens_Transactions_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/SwapListResponseDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    SwapListResponseDTO:
      type: object
      description: Swap list response data
      properties:
        swaps:
          type: array
          description: List of swap transactions
          items:
            $ref: "#/components/schemas/TradeHistoryDTO"
        lastId:
          type: string
          description: Last ID for pagination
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
    TradeHistoryDTO:
      type: object
      description: Swap transaction data
      properties:
        ts:
          type: string
          description: Transaction time (timestamp)
        tp:
          type: string
          description: Transaction type (buy/sell)
        t0a:
          type: string
          description: Base token address
        t1a:
          type: string
          description: Quote token address
        t0s:
          type: string
          description: Base token symbol
        t1s:
          type: string
          description: Quote token symbol
        eid:
          type: integer
          format: int32
          description: exchange id
        en:
          type: string
          description: exchange name
        f:
          type: string
          description: factory address
        a0:
          type: number
          description: Base token amount
        a1:
          type: number
          description: Quote token amount
        t0pu:
          type: number
          description: Price in USD
        t1pu:
          type: number
          description: Price in USD
        q:
          type: number
          description: Price in quote
        v:
          type: number
          description: Total transaction value in USD
        qi:
          type: integer
          format: int32
          description: quoteIndex
        ma:
          type: string
          description: Maker address
        ex:
          type: boolean
          description: exclude
        txtp:
          type: integer
          format: int32
          description: exclude
        tx:
          type: string
          description: Transaction hash
        h:
          type: string
          description: height
        txId:
          type: string
          description: txId
        lgid:
          type: string
          description: Log ID
        t0t:
          type: boolean
          description: t0top
        t1t:
          type: boolean
          description: t1top
        tags:
          type: array
          description: holder tags
          items:
            $ref: "#/components/schemas/TagDTO"
        tc:
          type: string
          description: transaction count
        kn:
          type: string
          description: kol name
        kpn:
          type: string
          description: kol public name
        klu:
          type: string
          description: kol logo url
        t0pt:
          type: string
          description: Token0 position type (open/close/add/reduce)
        t1pt:
          type: string
          description: Token1 position type (open/close/add/reduce)
    TagDTO:
      type: object
      description: Tag of swap tx
      properties:
        name:
          type: string
          description: Tag type
        value:
          type: integer
          format: int32
          description: Tag value
```
