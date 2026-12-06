## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Issuer

`GET /v5/real-world-assets/issuers`

[Back to Real World Assets endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets#issuer)

Returns a single issuer with its full list of linked tokens (the cryptos issued by that issuer, each tied to an RWA asset). Requires a single `issuer_id`, which you can obtain from `/v5/real-world-assets/issuers/list` (Issuers List). Mirrors `/v1/cryptocurrency/category`, which returns one category with its nested coins.

**Cache / Update frequency:** Every 30 seconds.  
**Plan credit use:** 1 call credit per request, no matter the query size.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/real-world-assets/issuers" \
  --data-urlencode "issuer_id=6a2d54b697c45356b1a634f4" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.realWorldAssets.issuers({
  query: { issuer_id: "6a2d54b697c45356b1a634f4" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.real_world_assets.issuers(issuer_id="6a2d54b697c45356b1a634f4")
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

	result, err := cmc.RealWorldAssets.Issuers(context.Background(), &coinmarketcap.RealWorldAssetsIssuersParams{
		IssuerID: "6a2d54b697c45356b1a634f4",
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
path: /v5/real-world-assets/issuers
operationId: getV5RealWorldAssetsIssuers
parameters:
  - name: issuer_id
    in: query
    required: true
    schema:
      type: string
    description: "A single issuer ID (24-char hex). Example: `6a2d54b697c45356b1a634f4`. Obtain it from `/v5/real-world-assets/issuers/list`."
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: Optionally offset the start (1-based index) into the linked-tokens list.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Optionally specify the page size for the linked-tokens list. Default 100, max 250.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/RWA_Issuer_-_Response_Model"
  errors:
    - 400
    - 401
    - 403
    - 429
    - 500
```

## Components

```yaml
components:
  schemas:
    RWA_Issuer_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/RWA_Issuer_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    RWA_Issuer_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        name:
          type: string
          description: Issuer display name.
        website:
          type:
            - string
            - "null"
          description: Issuer website; `null` when absent.
        logo:
          type:
            - string
            - "null"
          description: Single small-size logo URL; `null` when the issuer has no logo.
        tokens:
          type: array
          description: Tokens issued by this issuer.
          items:
            type: object
            properties:
              name:
                type: string
                description: Token name (e.g. `SpaceX tokenized stock (Backpack)`).
              symbol:
                type: string
                description: Token symbol (e.g. `SPCX`).
              crypto_id:
                type: integer
                description: CoinMarketCap cryptocurrency ID of the token.
              rwa_id:
                type:
                  - integer
                  - "null"
                description: The RWA asset this token represents; `null` if not yet mapped to an RWA asset.
        issuer_id:
          type: string
          description: Issuer ID (24-char hex).
        num_tokens:
          type: integer
          description: Total linked tokens for this issuer.
        total_size:
          type: integer
          description: Total number of matching records across all pages.
        has_more:
          type: boolean
          description: "`true` if more records exist beyond this page, else `false`."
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
