## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# CMC Crypto Fear and Greed Latest

`GET /v3/fear-and-greed/latest`

[Back to Global Metrics endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics#cmc-crypto-fear-and-greed-latest)

Returns the lastest CMC Crypto Fear and Greed value.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v3/fear-and-greed/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:**  Every 15 minutes.     
**Plan credit use:** 1 call credit per request.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v3/fear-and-greed/latest" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v3/fear-and-greed/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.globalMetrics.fearandgreedLatest({});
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

result = cmc.global_metrics.fearandgreed_latest()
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

	result, err := cmc.GlobalMetrics.FearandgreedLatest(context.Background())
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
path: /v3/fear-and-greed/latest
operationId: getV3FearandgreedLatest
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Fear_and_Greed_Latest_-_Response_Model"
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
    Fear_and_Greed_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Fear_and_Greed_Latest_-_Response_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Fear_and_Greed_Latest_-_Response_Object:
      type: object
      description: The latest CMC Fear and Greed value.
      required:
        - value
        - value_classification
        - update_time
      properties:
        value:
          type: integer
          description: |-
            The value of CMC Fear and Greed. 

            When the value is closer to 0, the market is in Extreme Fear, and investors have over-sold irrationally. 

            When the value is closer to 100, the market is in Extreme Greed, indicating a likely market correction.
          minimum: 0
          maximum: 100
        value_classification:
          type: string
          description: |-
            The value classication of CMC Fear and Greed.   
                
            1 ≤ x < 20: Extreme Fear   
            20 ≤ x < 40: Fear   
            40 ≤ x < 60: Neutral   
            60 ≤ x < 80: Greed   
            80 ≤ x ≤ 100: Extreme Greed
        update_time:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this record was updated.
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
