## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get token detail

`GET /v1/dex/token`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-token-detail)

Get detailed information for a specific token

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/token`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/token" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "address=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/token` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.token({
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

result = cmc.token.token(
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

	result, err := cmc.Token.Token(context.Background(), &coinmarketcap.TokenTokenParams{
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
path: /v1/dex/token
operationId: getToken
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
        $ref: "#/components/schemas/V1_DEX_Token_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Token_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/TokenDetailDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    TokenDetailDTO:
      type: object
      description: Detailed token information
      properties:
        n:
          type: string
          description: Token name
        sym:
          type: string
          description: Token symbol
        addr:
          type: string
          description: Token address
        plt:
          type: string
          description: Platform name
        pdex:
          type: string
          description: Token platform dexer name (pdex)
        pcid:
          type: integer
          format: int32
          description: Token platform crypto ID (pcid)
        pid:
          type: integer
          format: int32
          description: Platform ID
        dec:
          type: integer
          format: int32
          description: Token decimals
        crt:
          type: string
          description: Token creator address
        own:
          type: string
          description: Token owner address
        rnc:
          type: string
          description: Renounced address
        web:
          type: string
          description: Project website
        tw:
          type: string
          description: Twitter URL
        tg:
          type: string
          description: Telegram URL
        lg:
          type: string
          description: Logo URL
        pubAt:
          type: string
          description: Token publish timestamp
        lchAt:
          type: string
          description: Token launched timestamp
        fdv:
          type: string
          description: Fully Diluted Valuation
        mcap:
          type: string
          description: Market capitalization
        ts:
          type: string
          description: Total token supply
        bs:
          type: string
          description: Burned supply
        cs:
          type: string
          description: Circulating supply
        liqUsd:
          type: string
          description: Liquidity (USD)
        liq:
          type: string
          description: Liquidity (native)
        hld:
          type: string
          description: Holder count
        p:
          type: string
          description: Token price in USD
        ph24h:
          type: string
          description: 24h price high
        pl24h:
          type: string
          description: 24h price low
        pt:
          type: string
          description: Price last updated timestamp
        fpt:
          type: string
          description: Timestamp of the first time this token had a price
        fpct:
          type: string
          description: Timestamp when the first pool for this token was created
        bcr:
          type: number
          format: double
          description: Bonding curve ratio
        sts:
          type: array
          description: Token statistics
          items:
            $ref: "#/components/schemas/TokenStatsDTO"
        pls:
          type: array
          description: Top liquidity pools
          items:
            $ref: "#/components/schemas/TokenTopPoolDTO"
        turl:
          type: string
          description: DEX trading URL
        nps:
          type: string
          description: Number of top pools
        tsrc:
          type: string
          description: Pool source
        rl:
          type: string
          description: Token risk level
        lf:
          type: integer
          format: int32
          description: Listed flag (1 = listed, 0 = unlisted)
        cid:
          type: integer
          format: int32
          description: Crypto currency ID
        lmc:
          type: string
          description: Listing market capitalization
        lsmc:
          type: string
          description: Listing self-reported market capitalization
        lsrcs:
          type: string
          description: Listing self-reported circulating supply
        ltcs:
          type: string
          description: Listing circulating supply
        ltda:
          type: string
          description: Listing token date added
        cexs:
          type: array
          description: Centralized exchange listings
          items:
            $ref: "#/components/schemas/CryptoCurrencyExchangeDTO"
        sig:
          $ref: "#/components/schemas/DexTokenSignalDTO"
        ecs:
          type: integer
          format: int32
          description: Binance exclusive code, 1 - exclusive
        la:
          type: integer
          format: int32
          description: show listed alert, 1-show,0-hide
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
    TokenStatsDTO:
      type: object
      description: Statistics data for token in specific interval
      properties:
        tp:
          type: string
          description: Stat type, e.g., '1h', '24h', '7d'
        vu:
          type: string
          description: Total volume (string formatted)
        txs:
          type: string
          description: Total number of transactions
        nb:
          type: string
          description: Number of buy transactions
        ns:
          type: string
          description: Number of sell transactions
        bvu:
          type: string
          description: Buy volume
        svu:
          type: string
          description: Sell volume
        but:
          type: string
          description: Number of unique buyers
        sut:
          type: string
          description: Number of unique sellers
        pc:
          type: number
          format: float
          description: Price change rate (e.g. 5.23 means +5.23%)
        ut:
          type: string
          description: Number of unique traders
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
    CryptoCurrencyExchangeDTO:
      type: object
      description: Centralized exchange information
      properties:
        id:
          type: integer
          format: int32
          description: Exchange ID, e.g. 270
        slug:
          type: string
          description: Exchange slug, e.g. binance
        n:
          type: string
          description: Full exchange name, e.g. Binance
        lg:
          type: string
          description: Logo URL, e.g. https://s2.coinmarketcap.com/static/img/exchanges/64x64/270.png
        wst:
          type: string
          description: Exchange website URL
        cat:
          type: array
          description: Exchange categories, e.g. SPOT, DERIVATIVES
          items:
            type: string
            description: Exchange categories, e.g. SPOT, DERIVATIVES
    DexTokenSignalDTO:
      type: object
      description: Token signal
      properties:
        mtp:
          type: number
          description: highestPrice / firstSignalPrice
        psc:
          type: integer
          format: int64
          description: push count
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
