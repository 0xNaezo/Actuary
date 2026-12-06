## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get platform detail

`GET /v1/dex/platform/detail`

[Back to Platform endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/platform.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/platform#get-platform-detail)

Get detailed information for a specific platform

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/platform/detail`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/platform/detail" \
  --data-urlencode "platformName=ethereum" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/platform/detail` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.platform.detail({
  query: { platformName: "ethereum" },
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

result = cmc.platform.detail(platform_name="ethereum")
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

	result, err := cmc.Platform.Detail(context.Background(), &coinmarketcap.PlatformDetailParams{
		PlatformName: coinmarketcap.String("ethereum"),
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
path: /v1/dex/platform/detail
operationId: getPlatformDetail
parameters:
  - name: platformName
    in: query
    required: false
    schema:
      type: string
    description: Platform name
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V1_DEX_Platform_Detail_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Platform_Detail_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/PlatformDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    PlatformDTO:
      type: object
      description: Data Transfer Object representing a supported blockchain platform
      properties:
        id:
          type: integer
          format: int32
          description: Unique platform ID
        n:
          type: string
          description: Platform name
        i:
          type: string
          description: Icon URL for the platform
        uf:
          type: string
          description: URL format for block explorer (contract/token)
        dn:
          type: string
          description: Number of supported DEXs on this platform
        txuf:
          type: string
          description: URL format for viewing transactions
        v:
          type: boolean
          description: Whether the platform is visible in the UI
        p:
          type: boolean
          description: Whether the platform is pinned (e.g., prioritized display)
        addrUrl:
          type: string
          description: URL format for address explorer
        chId:
          type: integer
          format: int32
          description: Internal chain ID
        puf:
          type: string
          description: URL format for pool explorer
        wcId:
          type: integer
          format: int32
          description: Wrapped native token ID (e.g., WETH)
        hl:
          type: integer
          format: int32
          description: Whether the platform is highlighted
        ho:
          type: integer
          format: int32
          description: Display order for highlighted platforms
        pltA:
          type: string
          description: platform acronym
        cid:
          type: integer
          format: int32
        na:
          type: string
          description: Address used for this platform's native coin, for example `0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee` on EVM chains.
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
