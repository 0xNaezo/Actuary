## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get top gainers and losers

`POST /v1/dex/gainer-loser/list`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-top-gainers-and-losers)

Get list of top gainer and loser tokens

#### Code examples

cURL:

```bash
curl -X POST "https://pro-api.coinmarketcap.com/v1/dex/gainer-loser/list" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"pageSize":10}'
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.token.gainerLoserList({
  body: { pageSize: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap
from coinmarketcap.models import DqueryMarketRequestDTO

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

body = DqueryMarketRequestDTO.from_dict({"pageSize": 10})
result = cmc.token.gainer_loser_list(body=body)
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

	result, err := cmc.Token.GainerLoserList(context.Background(), coinmarketcap.TokenGainerLoserListBody{
		PageSize: coinmarketcap.Ptr[int32](10),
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
path: /v1/dex/gainer-loser/list
operationId: getGainerLoserList
requestBody:
  required: true
  content:
    application/json:
      $ref: "#/components/schemas/DqueryMarketRequestDTO"
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Gainer_Loser_List_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    DqueryMarketRequestDTO:
      type: object
      description: Market list request
      properties:
        platformIds:
          type: string
          description: Platform IDs, comma separated
        interval:
          type: string
          description: Time interval
        nextPageIndex:
          type: string
          description: Next page cursor
        pageSize:
          type: integer
          format: int32
          description: Page size
        filter:
          $ref: "#/components/schemas/LeaderboardFilterDTO"
        sortBy:
          type: string
          description: Sort field
        sortType:
          type: string
          description: "Sort type: asc or desc"
    V1_DEX_Gainer_Loser_List_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/GainerLeaderBoardResponseDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    LeaderboardFilterDTO:
      type: object
      description: The request parameters for querying the token leaderboard
      properties:
        hideFourMeme:
          type: boolean
          description: Whether to hide four.meme tokens
        hidePumpFun:
          type: boolean
          description: Whether to hide PumpFun tokens
        hideMoonshot:
          type: boolean
          description: Whether to hide Moonshot tokens
        auditPassed:
          type: boolean
          description: Only include tokens that passed audit
        social:
          type: boolean
          description: Only include tokens with social media presence
        minAge:
          type: integer
          format: int32
          description: Minimum token age in minutes
        maxAge:
          type: integer
          format: int32
          description: Maximum token age in minutes
        minMarketCap:
          type: number
          description: Minimum market cap (USD)
        maxMarketCap:
          type: number
          description: Maximum market cap (USD)
        minLiquidity:
          type: number
          description: Minimum liquidity (USD)
        maxLiquidity:
          type: number
          description: Maximum liquidity (USD)
        volume:
          type: array
          description: Volume filter ranges (e.g. 1000~5000)
          items:
            $ref: "#/components/schemas/RangeFilterDto"
        txns:
          type: array
          description: Transaction count filter ranges
          items:
            $ref: "#/components/schemas/RangeFilterDto"
        buys:
          type: array
          description: Buy count filter ranges
          items:
            $ref: "#/components/schemas/RangeFilterDto"
        sells:
          type: array
          description: Sell count filter ranges
          items:
            $ref: "#/components/schemas/RangeFilterDto"
        priceChange:
          type: array
          description: Price range filter ranges
          items:
            $ref: "#/components/schemas/RangeFilterDto"
        boostType:
          type: string
          description: Boost filter type
          enum:
            - all, onlyBoost, hideBoost
        allFieldsEmpty:
          type: boolean
    GainerLeaderBoardResponseDTO:
      type: object
      description: Response object for the Gainer Leaderboard API
      properties:
        leaderboardList:
          type: array
          description: List of token leaderboard entries
          items:
            $ref: "#/components/schemas/TokenLeaderboardDTO"
        pageNum:
          type: integer
          format: int32
          description: Current page number
        pageSize:
          type: integer
          format: int32
          description: Number of entries per page
        total:
          type: string
          description: Total number of matching entries
        hasNextPage:
          type: boolean
          description: Whether there is another page after the current one
        lastUpdateTime:
          type: integer
          format: int64
          description: Timestamp (in milliseconds) when the data was last updated
        nextPageIndex:
          type: string
          description: Cursor to be used for fetching the next page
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
    RangeFilterDto:
      type: object
      description: Generic range filter structure
      properties:
        min:
          type: string
          description: Minimum value as string, e.g., 1000
        max:
          type: string
          description: Maximum value as string, e.g., 5000
        type:
          type: string
          description: Metric type, e.g. Refer to RangeFilterStatType for valid values. 5m, 1h, 4h, 24h
    TokenLeaderboardDTO:
      type: object
      description: Token leaderboard response DTO
      properties:
        n:
          type: string
          description: Token name (n)
        sym:
          type: string
          description: Token symbol (sym)
        addr:
          type: string
          description: Token address (addr)
        plt:
          type: string
          description: Token platform name (plt)
        pid:
          type: integer
          format: int32
          description: Token platform ID (pid)
        pdex:
          type: string
          description: Token platform dexer name (pdex)
        pcid:
          type: integer
          format: int32
          description: Token platform crypto ID (pcid)
        web:
          type: string
          description: Token website (web)
        tw:
          type: string
          description: Twitter (tw)
        tg:
          type: string
          description: Telegram (tg)
        lg:
          type: string
          description: Logo URL (lg)
        pubAt:
          type: string
          description: Publish timestamp in ms (pubAt)
        lchAt:
          type: string
          description: Launch timestamp in ms (lchAt)
        fdv:
          type: string
          description: Fully Diluted Valuation (fdv)
        mcap:
          type: string
          description: Market Cap (mcap)
        liqUsd:
          type: string
          description: Liquidity USD (liqUsd)
        liq:
          type: string
          description: Liquidity (liq)
        hld:
          type: integer
          format: int32
          description: Holder count (hld)
        p:
          type: string
          description: Price USD (p)
        np:
          type: string
          description: native Price (np)
        pt:
          type: string
          description: Price timestamp (pt)
        v24h:
          type: string
          description: 24h Volume USD (v24h)
        t24h:
          type: string
          description: 24h Transactions (t24h)
        ch24h:
          type: string
          description: 24h Price Change (ch24h)
        thr:
          type: string
          description: Top Holder Rate (thr)
        dhr:
          type: string
          description: Developer Holder Rate (dhr)
        bcr:
          type: string
          description: Bonding Curve Ratio (bcr)
        hcnt:
          type: integer
          format: int32
          description: Holder Count (hcnt)
        tsrc:
          type: string
          description: token Source (src) — e.g. four.meme, pump.fun, moonshot
        sts:
          type: array
          description: Token statistics (sts)
          items:
            $ref: "#/components/schemas/TokenStatsDTO"
        rl:
          type: string
          description: Token security status
        ts:
          type: string
          description: total supply (ts)
        bs:
          type: string
          description: burn supply (bs)
        dec:
          type: integer
          format: int32
          description: decimals
        sig:
          $ref: "#/components/schemas/DexTokenSignalDTO"
        beScore:
          type: number
          format: double
          description: Meme binance exclusive Score
        beRank:
          type: integer
          format: int32
          description: Meme binance exclusive rank
        pltA:
          type: string
          description: Token platform acronym name
        ecs:
          type: integer
          format: int32
          description: Binance exclusive code, 1 - exclusive
        tags:
          type: array
          description: Token tags
          items:
            type: string
            description: Token tags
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
```
