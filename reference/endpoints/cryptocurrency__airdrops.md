## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Airdrops

`GET /v1/cryptocurrency/airdrops`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#airdrops)

Returns a list of past, present, or future airdrops which have run on CoinMarketCap.

**Cache / Update frequency:** Data is updated only as needed, every 30 seconds.  
**Plan credit use:** 1 API call credit per request no matter query size.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/cryptocurrency/airdrops" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.airdrops({
  query: { limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.airdrops(limit=10)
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

	result, err := cmc.Cryptocurrency.Airdrops(context.Background(), &coinmarketcap.CryptocurrencyAirdropsParams{
		Limit: coinmarketcap.Int(10),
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
path: /v1/cryptocurrency/airdrops
operationId: getV1CryptocurrencyAirdrops
parameters:
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: Optionally offset the start (1-based index) of the paginated list of items to return.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Optionally specify the number of results to return. Use this parameter and the "start" parameter to determine your own pagination size.
  - name: status
    in: query
    required: false
    schema:
      type: string
      enum:
        - ENDED
        - ONGOING
        - UPCOMING
    description: What status of airdrops.
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "Filtered airdrops by one cryptocurrency CoinMarketCap IDs. Example: 1"
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively filter airdrops by a cryptocurrency slug. Example: "bitcoin"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively filter airdrops one cryptocurrency symbol. Example: "BTC".'
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Airdrops_-_Response_Model"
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
    Airdrops_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Airdrops_-_Airdrop_Array"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Airdrops_-_Airdrop_Array:
      type: array
      description: Array of airdrop object results.
      items:
        $ref: "#/components/schemas/Airdrops_-_Airdrop_Object"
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
    Airdrops_-_Airdrop_Object:
      type: object
      description: Airdrop object for each result
      required:
        - id
        - start_date
        - end_date
      properties:
        id:
          type: string
          description: The unique ID of the airdrop
        project_name:
          type: string
          description: The project name
        description:
          type: string
          description: The description of the airdrop.
        status:
          type: string
          description: The current status of the airdrop.
        coin:
          $ref: "#/components/schemas/coin"
        start_date:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was added to CoinMarketCap.
        end_date:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was added to CoinMarketCap.
        total_prize:
          type: string
        winner_count:
          type: integer
        link:
          type: string
          description: A link to the airdrop information.
    coin:
      type: object
      required:
        - id
        - name
        - symbol
        - slug
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for this asset.
        name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for this cryptocurrency.
        slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name.
```
