## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Get security detail

`GET /v1/dex/security/detail`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#get-security-detail)

Get security audit information for a token

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/dex/security/detail`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/dex/security/detail" \
  --data-urlencode "platformName=ethereum" \
  --data-urlencode "address=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/dex/security/detail` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.securityDetail({
  query: {
    platformName: "ethereum",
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

result = cmc.token.security_detail(
    platform_name="ethereum",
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

	result, err := cmc.Token.SecurityDetail(context.Background(), &coinmarketcap.TokenSecurityDetailParams{
		PlatformName: coinmarketcap.String("ethereum"),
		Address:      coinmarketcap.String("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"),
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
path: /v1/dex/security/detail
operationId: getSecurityDetail
parameters:
  - name: platformName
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
        $ref: "#/components/schemas/V1_DEX_Security_Detail_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V1_DEX_Security_Detail_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/TokenSecurityResponseDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    TokenSecurityResponseDTO:
      type: object
      description: Token security response
      properties:
        platformName:
          type: string
          description: Platform name
        platformId:
          type: integer
          format: int32
          description: Platform ID
        tokenContractAddress:
          type: string
          description: Token contract address
        securityLevel:
          type: string
          description: Overall security level
        categoryLevel:
          type: string
          description: Overall category level
        securityBatchLevel:
          type: integer
          format: int32
          description: Overall security batch level
        extra:
          $ref: "#/components/schemas/BnSecurityExtraInfoDTO"
        securityItems:
          type: array
          description: Detailed security items
          items:
            $ref: "#/components/schemas/SecurityItem"
        evmDisplay:
          $ref: "#/components/schemas/DisplayItem"
        solanaDisplay:
          $ref: "#/components/schemas/DisplayItem"
        exist:
          type: boolean
          description: token security exist
        tags:
          type: array
          description: token security exist
          items:
            type: string
            description: token security exist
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
    BnSecurityExtraInfoDTO:
      type: object
      description: Extra security metadata provided by external vendors or on-chain analysis
      properties:
        buyTax:
          type: string
          description: Buy tax
        sellTax:
          type: string
          description: Sell tax
        isFlaggedByVendor:
          type: boolean
          description: Whether the token is flagged by third-party security vendors
        isVerified:
          type: boolean
          description: Whether the token contract is verified
        isReported:
          type: boolean
          description: Whether the token has been reported by users or security platforms
        source:
          type: string
          description: Data source of the security information
    SecurityItem:
      type: object
      description: Detailed security item
      properties:
        code:
          type: string
          description: Rule code
        riskCode:
          type: string
          description: Risk classification code
        riskyLevel:
          type: string
          description: Risk level
        isHit:
          type: boolean
          description: Whether the risk was hit
        order:
          type: integer
          format: int32
          description: Display order
        des:
          type: string
          description: Risk description
        groupId:
          type: string
          description: Group ID for categorization
    DisplayItem:
      type: object
      description: Security item display flags for EVM or Solana
      properties:
        honeypotStatus:
          type: string
          description: EVM - Honeypot status
        unverifiedContractStatus:
          type: string
          description: EVM - Unverified contract status
        mintableStatus:
          type: string
          description: Solana - Mintable token status
        freezableStatus:
          type: string
          description: Solana - Freezable status
        rugPullStatus:
          type: string
          description: Solana - Rug pull detection
        fakeTokenStatus:
          type: string
          description: Solana - Fake token detection
```
