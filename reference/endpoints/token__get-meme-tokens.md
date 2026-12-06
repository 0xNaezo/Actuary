## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get meme tokens

`POST /v1/dex/meme/list`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-meme-tokens)

Get list of meme tokens

#### Code examples

cURL:

```bash
curl -X POST "https://pro-api.coinmarketcap.com/v1/dex/meme/list" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"protocol":1,"limit":10}'
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.token.memeList({
  body: { protocol: 1, limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap
from coinmarketcap.models import DqueryMemeRequestDTO

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

body = DqueryMemeRequestDTO.from_dict({"protocol": 1, "limit": 10})
result = cmc.token.meme_list(body=body)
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

	result, err := cmc.Token.MemeList(context.Background(), coinmarketcap.TokenMemeListBody{
		Protocol: coinmarketcap.Ptr[int32](1),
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
method: POST
path: /v1/dex/meme/list
operationId: getMemeList
requestBody:
  required: true
  content:
    application/json:
      $ref: "#/components/schemas/DqueryMemeRequestDTO"
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Meme_List_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    DqueryMemeRequestDTO:
      type: object
      description: Meme coin request
      properties:
        protocol:
          type: integer
          format: int32
          description: Protocol code
        exclusive:
          type: integer
          format: int32
          description: Binance exclusive flag
        limit:
          type: integer
          format: int32
          description: Result limit
        newCreationFilter:
          $ref: "#/components/schemas/MemeCoinFilterDTO"
        aboutGraduateFilter:
          $ref: "#/components/schemas/MemeCoinFilterDTO"
        graduateFilter:
          $ref: "#/components/schemas/MemeCoinFilterDTO"
    V1_DEX_Meme_List_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/MemeCoinResponseDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    MemeCoinFilterDTO:
      type: object
      description: Filter criteria for meme coins
      properties:
        topHoldersLessThan:
          type: boolean
          description: Whether top holders collectively hold less than a certain threshold
        devSoldAll:
          type: boolean
          description: Whether the developer has sold all of their tokens
        devStillHolding:
          type: boolean
          description: dev still holding
        social:
          type: boolean
          description: Whether the token has social media presence
        minAge:
          type: integer
          format: int32
          description: Minimum token age in minutes (≥0)
        maxAge:
          type: integer
          format: int32
          description: Maximum token age in minutes (≥0)
        minMarketCap:
          type: number
          description: Minimum market cap in USD (≥0)
        maxMarketCap:
          type: number
          description: Maximum market cap in USD (≥0)
        minLiquidity:
          type: number
          description: Minimum liquidity value in USD (≥0)
        maxLiquidity:
          type: number
          description: Maximum liquidity value in USD (≥0)
        minBondingCurve:
          type: number
          description: Minimum bonding curve value (≥0)
        maxBondingCurve:
          type: number
          description: Maximum bonding curve value (≥0)
        minDevHolding:
          type: number
          description: Minimum DEX holding amount (≥0)
        maxDevHolding:
          type: number
          description: Maximum DEX holding amount (≥0)
        minHolders:
          type: integer
          format: int32
          description: Minimum number of token holders (≥0)
        maxHolders:
          type: integer
          format: int32
          description: Maximum number of token holders (≥0)
        minVolume:
          type: number
          description: Minimum trading volume (≥0)
        maxVolume:
          type: number
          description: Maximum trading volume (≥0)
        minTxns:
          type: integer
          format: int64
          description: Minimum 24h transaction count (≥0)
        maxTxns:
          type: integer
          format: int64
          description: Maximum 24h transaction count (≥0)
        minBuys:
          type: integer
          format: int64
          description: Minimum 24h buy transaction count (≥0)
        maxBuys:
          type: integer
          format: int64
          description: Maximum 24h buy transaction count (≥0)
        minSells:
          type: integer
          format: int64
          description: Minimum 24h sell transaction count (≥0)
        maxSells:
          type: integer
          format: int64
          description: Maximum 24h sell transaction count (≥0)
        minTop10Holding:
          type: number
          format: double
          description: Minimum Top10Holding (≥0)
        maxTop10Holding:
          type: number
          format: double
          description: Maximum Top10Holding (≥0)
        minSnipers:
          type: number
          format: double
          description: Minimum Snipers (≥0)
        maxSnipers:
          type: number
          format: double
          description: Maximum Snipers (≥0)
        minInsiders:
          type: number
          format: double
          description: Minimum Insiders (≥0)
        maxInsiders:
          type: number
          format: double
          description: Maximum Insiders (≥0)
    MemeCoinResponseDTO:
      type: object
      description: Response object containing categorized meme coin results
      properties:
        newCreations:
          type: array
          items:
            $ref: "#/components/schemas/MemeCoinResultDTO"
        aboutGraduates:
          type: array
          items:
            $ref: "#/components/schemas/MemeCoinResultDTO"
        graduates:
          type: array
          items:
            $ref: "#/components/schemas/MemeCoinResultDTO"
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
    MemeCoinResultDTO:
      type: object
      description: List of meme coins that have graduated
      properties:
        plt:
          type: integer
          format: int32
          description: Token platform ID
        cid:
          type: string
          description: chain platform id
        pr:
          type: integer
          format: int32
          description: Platform crypto id
        pn:
          type: string
          description: Platform name
        it:
          type: string
          description: Item link
        addr:
          type: string
          description: Token address
        n:
          type: string
          description: Name of the token
        sym:
          type: string
          description: Symbol of the token
        lg:
          type: string
          description: URL to the token's logo image
        tw:
          type: string
          description: Twitter URL
        web:
          type: string
          description: Official website URL
        tg:
          type: string
          description: Telegram URL
        pt:
          type: integer
          format: int64
          description: "Token protocol type: 1001=Pump.fun, 1002=Moonshot, 2001=Four.meme"
        pubAt:
          type: integer
          format: int64
          description: Timestamp when the token was published, in milliseconds since epoch
        dec:
          type: integer
          format: int32
          description: Number of decimals
        tp:
          type: string
          description: Total supply of the token
        bc:
          type: number
          description: Bonding curve progress percentage (0~1)
        mcap:
          type: number
          description: Market capitalization in USD
        liq:
          type: number
          description: Liquidity value in USD
        vu:
          type: number
          description: Trading volume in USD over the last 24 hours
        np:
          type: number
          description: Native price of the token (in native currency, e.g., SOL)
        p:
          type: number
          description: Price of the token in USD
        txs:
          type: integer
          format: int64
          description: Total number of transactions associated with this token
        nb:
          type: integer
          format: int64
          description: Number of buy transactions in the last 24 hours
        ns:
          type: integer
          format: int64
          description: Number of sell transactions in the last 24 hours
        htp:
          type: number
          format: double
          description: Percentage of tokens held by top 10 wallets
        hdp:
          type: number
          format: double
          description: Percentage of tokens held by developer wallets
        hsp:
          type: number
          format: double
          description: Percentage of tokens held by sniper wallets
        hip:
          type: number
          format: double
          description: Percentage of tokens held by insider wallets
        dsp:
          type: number
          format: double
          description: Percentage of tokens sold by DEX developers
        dmc:
          type: integer
          format: int32
          description: Number of times the token has migrated from a DEX
        ms:
          type: integer
          format: int32
          description: Migration status
        mt:
          type: integer
          format: int64
          description: Timestamp when the token was migrated, in milliseconds since epoch
        md:
          type: string
          description: Name of the DEX where the token was migrated to
        h:
          type: integer
          format: int64
          description: Total number of unique token holders
        ecs:
          type: integer
          format: int32
          description: Binance exclusive code, 1 - exclusive
```
