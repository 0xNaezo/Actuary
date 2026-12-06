## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get holder trend list

`GET /v1/dex/holders/trend/list`

[Back to Holder endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/holder.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/holder#get-holder-trend-list)

Get detailed information for holders trend list

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/holders/trend/list" \
  --data-urlencode "platform=ethereum" \
  --data-urlencode "tokenAddress=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  --data-urlencode "interval=1d" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.holder.holdTrendList({
  query: {
    platform: "ethereum",
    tokenAddress: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    interval: "1d",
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

result = cmc.holder.hold_trend_list(
    platform="ethereum",
    token_address="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    interval="1d",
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
	cmc, err := coinmarketcap.New(coinmarketcap.WithAPIKey(os.Getenv("CMC_PRO_API_KEY")))
	if err != nil {
		log.Fatal(err)
	}

	result, err := cmc.Holder.HoldTrendList(context.Background(), &coinmarketcap.HolderHoldTrendListParams{
		Platform:     coinmarketcap.String("ethereum"),
		TokenAddress: coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
		Interval:     coinmarketcap.String("1d"),
		Limit:        coinmarketcap.Ptr[int32](10),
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
path: /v1/dex/holders/trend/list
operationId: getHoldTrendList
parameters:
  - name: platform
    in: query
    required: false
    schema:
      type: string
    description: Platform name or id
  - name: tokenAddress
    in: query
    required: false
    schema:
      type: string
    description: Token  address
  - name: interval
    in: query
    required: false
    schema:
      type: string
    description: "Kline interval: 1d"
  - name: from
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: start timestamp
  - name: to
    in: query
    required: false
    schema:
      type: integer
      format: int64
    description: End timestamp
  - name: limit
    in: query
    required: false
    schema:
      type: integer
      format: int32
    description: Number of to load
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Holders_Trend_List_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Holders_Trend_List_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/HolderTrendVO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    HolderTrendVO:
      type: object
      properties:
        ts:
          type: string
        endTs:
          type: string
        platform:
          type: integer
          format: int32
        tokenAddress:
          type: string
        holders:
          type: string
        holdingRatioOfTop100:
          type: string
        holdingRatioOfTop50:
          type: string
        holdingRatioOfTop10:
          type: string
        totalBalanceOfTop100:
          type: string
        totalBalanceOfTop50:
          type: string
        totalBalanceOfTop10:
          type: string
        biggerThan10DHolders:
          type: string
        avgBalanceAllHolders:
          type: string
        avgBalanceOfTop100:
          type: string
        avgPositionCostOfTop100:
          type: string
        avgSellPriceOfTop100:
          type: string
        tagHolder:
          type: string
        avgBalanceUSDAllHolders:
          type: string
        avgBalanceUSDOfTop100:
          type: string
        tagHolderTTHM:
          type: string
        price:
          type: string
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
