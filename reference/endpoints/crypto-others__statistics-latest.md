## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Statistics Latest

`GET /v1/blockchain/statistics/latest`

[Back to Crypto Others endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/crypto-others.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/crypto-others#statistics-latest)

Returns the latest blockchain statistics data for 1 or more blockchains. Bitcoin, Litecoin, and Ethereum are currently supported. Additional blockchains will be made available on a regular basis.

**Cache / Update frequency:** Every 15 seconds.  
**Plan credit use:** 1 call credit per request.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/blockchain/statistics/latest" \
  --data-urlencode "symbol=BTC" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptoOthers.blockchainStatisticsLatest({
  query: { symbol: "BTC" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.crypto_others.blockchain_statistics_latest(symbol="BTC")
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

	result, err := cmc.CryptoOthers.BlockchainStatisticsLatest(context.Background(), &coinmarketcap.CryptoOthersBlockchainStatisticsLatestParams{
		Symbol: coinmarketcap.String("BTC"),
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
path: /v1/blockchain/statistics/latest
operationId: getV1BlockchainStatisticsLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated cryptocurrency CoinMarketCap IDs to return blockchain data for. Pass `1,2,1027` to request all currently supported blockchains.
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: Alternatively pass one or more comma-separated cryptocurrency symbols. Pass `BTC,LTC,ETH` to request all currently supported blockchains.
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: Alternatively pass a comma-separated list of cryptocurrency slugs. Pass `bitcoin,litecoin,ethereum` to request all currently supported blockchains.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Blockchain_Statistics_Latest_-_Response_Model"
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
    Blockchain_Statistics_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Blockchain_Statistics_Latest_-_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Blockchain_Statistics_Latest_-_Results_map:
      type: object
      description: A map of blockchain objects by ID, symbol, or slug (as used in query parameters).
      additionalProperties:
        $ref: "#/components/schemas/Blockchain_Statistics_Latest_-_Blockchain_object"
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
    Blockchain_Statistics_Latest_-_Blockchain_object:
      type: object
      description: A blockchain object for every blockchain that matched list options.
      required:
        - id
        - slug
        - symbol
        - block_reward_static
        - consensus_mechanism
        - difficulty
        - hashrate_24h
        - pending_transactions
        - reduction_rate
        - total_blocks
        - total_transactions
        - tps_24h
        - first_block_timestamp
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for this blockchain's cryptocurrency.
        slug:
          type: string
          description: The web URL friendly shorthand version of the cryptocurrency's name.
        symbol:
          type: string
          description: The ticker symbol for the cryptocurrency.
        block_reward_static:
          type: string
          description: The reward assigned to the miner of a block excluding fees.
        consensus_mechanism:
          type: string
          description: The consensus mechanism used by the blockchain, for example, "proof-of-work" or "proof-of-stake".
        difficulty:
          type: string
          description: "The global block difficulty determining how hard to find a hash on this blockchain. *Note: This integer is returned as a string to use with BigInt libraries as it may exceed the max safe integer size for many programming languages.*"
        hashrate_24h:
          type: string
          description: "The average hashrate over the past 24 hours. *Note: This integer is returned as a string to use with BigInt libraries as it may exceed the max safe integer size for many programming languages.*"
        pending_transactions:
          type: string
          description: The number of pending transactions.
        reduction_rate:
          type: string
          description: The rate the block reward is adjusted at a specified interval.
        total_blocks:
          type: string
          description: The total number of blocks.
        total_transactions:
          type: string
          description: "The total number of transactions. *Note: This integer is returned as a string to use with BigInt libraries as it may exceed the max safe integer size for many programming languages.*"
        tps_24h:
          type: string
          description: The average transactions per second over the past 24 hours.
        first_block_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the time the first block was mined on this chain.
```
