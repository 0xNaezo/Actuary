## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get holder detail

`POST /v1/dex/holders/detail`

[Back to Holder endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/holder.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/holder#get-holder-detail)

Get detailed information for holders detail

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/holders/detail`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -X POST "https://pro-api.coinmarketcap.com/v1/dex/holders/detail" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"tokenAddress":"0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48","walletAddress":"0x28c6c06298d514db089934071355e5743bf21d60","platform":"ethereum","tag":"tag_all"}'
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/holders/detail` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.holder.detail({
  body: {
    tokenAddress: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    walletAddress: "0x28c6c06298d514db089934071355e5743bf21d60",
    platform: "ethereum",
    tag: "tag_all",
  },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap
from coinmarketcap.models import DqueryHoldersDetailRequestDTO

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])
# No API key? This endpoint also works with
# CoinMarketCap(environment="public")

body = DqueryHoldersDetailRequestDTO.from_dict({
    "tokenAddress": "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    "walletAddress": "0x28c6c06298d514db089934071355e5743bf21d60",
    "platform": "ethereum",
    "tag": "tag_all",
})
result = cmc.holder.detail(body=body)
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

	result, err := cmc.Holder.Detail(context.Background(), coinmarketcap.HolderDetailBody{
		TokenAddress:  coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
		WalletAddress: coinmarketcap.String("0x28c6c06298d514db089934071355e5743bf21d60"),
		Platform:      coinmarketcap.String("ethereum"),
		Tag:           coinmarketcap.String("tag_all"),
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
path: /v1/dex/holders/detail
operationId: getHolderDetail
requestBody:
  required: true
  content:
    application/json:
      $ref: "#/components/schemas/DqueryHoldersDetailRequestDTO"
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Holders_Detail_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    DqueryHoldersDetailRequestDTO:
      type: object
      description: holders detail request
      properties:
        tokenAddress:
          type: string
          description: Token contract address
        walletAddress:
          type: string
          description: Wallet address
        platform:
          type: string
          description: Blockchain platform
        tag:
          type: string
          description: tag enum [tag_all, tag_kol, tag_smart_money, tag_whale, tag_bot, tag_sniper, tag_dev]
    V1_DEX_Holders_Detail_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/HolderDetailVO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    HolderDetailVO:
      type: object
      properties:
        blockHeight:
          type: string
        firstActiveTime:
          type: string
        netBuyAmount:
          type: string
        realizedPnlPercent:
          type: string
        spotPosition:
          type: string
        buyVolume:
          type: string
        sellVolume:
          type: string
        buyUsd:
          type: string
        sellUsd:
          type: string
        buyCount:
          type: string
        sellCount:
          type: string
        avgBuyPriceUsd:
          type: string
        avgSellPriceUsd:
          type: string
        realizedPnl:
          type: string
        actualBalance:
          type: string
        price:
          type: string
        walletAddress:
          type: string
        tokenAddress:
          type: string
        platformId:
          type: integer
          format: int32
        percent:
          type: string
        balance:
          type: string
        totalSupply:
          type: string
        tokenAccount:
          type: string
        logoUrl:
          type: string
        name:
          type: string
        publicName:
          type: string
        tags:
          type: string
        addressExplorerUrl:
          type: string
        symbol:
          type: string
        nativeBalance:
          type: string
        fundingSource:
          type: string
        fundingTime:
          type: string
        lastActiveTime:
          type: string
        walletCreateTime:
          type: integer
          format: int64
        spotOpenTs:
          type: string
        spotClearanceTs:
          type: string
        tokenLogo:
          type: string
        tokenSymbol:
          type: string
        platformCryptoId:
          type: integer
          format: int32
        dexerPlatformName:
          type: string
        lowLiquidityFlag:
          type: integer
          format: int32
        memePumpInnerFlag:
          type: integer
          format: int32
        blackListFlag:
          type: integer
          format: int32
        stableCoinFlag:
          type: integer
          format: int32
        riskLevelFlag:
          type: integer
          format: int32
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
