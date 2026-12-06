## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Exchange Assets

`GET /v1/exchange/assets`

[Back to Exchange endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange#exchange-assets)

Returns the exchange assets in the form of token holdings. This information includes details like wallet address, cryptocurrency, blockchain platform, balance, and etc.

  * Only wallets containing at least 100,000 USD in balance are shown
  * Balances from wallets might be delayed
  
  ** Disclaimer:
  All information and data relating to the holdings in the third-party wallet addresses are provided by the third parties to CoinMarketCap, and CoinMarketCap does not confirm or verify the accuracy or timeliness of such information and data.
  The information and data are provided "as is" without warranty of any kind. CoinMarketCap shall have no responsibility or liability for these third parties’ information and data or have the duty to review, confirm, verify or otherwise perform any inquiry or investigation as to the completeness, accuracy, sufficiency, integrity, reliability or timeliness of any such information or data provided.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/exchange/assets" \
  --data-urlencode "id=270" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.exchange.assets({
  query: { id: "270" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.exchange.assets(id="270")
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

	result, err := cmc.Exchange.Assets(context.Background(), &coinmarketcap.ExchangeAssetsParams{
		ID: coinmarketcap.String("270"),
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
path: /v1/exchange/assets
operationId: getV1ExchangeAssets
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "A CoinMarketCap exchange ID. Example: 270"
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Exchange_Assets_-_Response_Model"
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
    Exchange_Assets_-_Response_Model:
      type: object
      properties:
        data:
          $ref: "#/components/schemas/data"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    data:
      type: array
      required:
        - Exchange Assets Wallets - Response Model
      items:
        $ref: "#/components/schemas/Exchange_Assets_Wallets_-_Response_Model"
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
    Exchange_Assets_Wallets_-_Response_Model:
      type: object
      required:
        - wallet_address
        - balance
        - platform
        - currency
      properties:
        wallet_address:
          type: string
          description: The address of the wallet
        balance:
          type: number
          description: The amount of coins/tokens held in this wallet
        platform:
          $ref: "#/components/schemas/The_blockchain_platform_where_the_assets_are_held_on."
        currency:
          $ref: "#/components/schemas/The_cryptocurrency_of_the_holdings_in_the_wallet."
    The_blockchain_platform_where_the_assets_are_held_on.:
      type: object
      properties:
        crypto_id:
          type: integer
          description: The CoinMarketCap ID for the blockchain platform where the assets are held on
        symbol:
          type: string
          description: The symbol for the blockchain platform where the assets are held on
        name:
          type: string
          description: The name for the blockchain platform where the assets are held on
    The_cryptocurrency_of_the_holdings_in_the_wallet.:
      type: object
      properties:
        crypto_id:
          type: integer
          description: The CoinMarketCap ID for the coin/token used for this wallet
        symbol:
          type: string
          description: The symbol for the coin/token used for this wallet
        name:
          type: string
          description: The name for the coin/token used for this wallet
        price_usd:
          type: number
          description: The price in USD for 1 coin/token
```
