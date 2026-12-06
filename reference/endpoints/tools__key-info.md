## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Key Info

`GET /v1/key/info`

[Back to Tools endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/tools.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/tools#key-info)

Returns API key details and usage stats. This endpoint can be used to programmatically monitor your key usage compared to the rate limit and daily/monthly credit limits available to your API plan. You may use the Developer Portal's account dashboard as an alternative to this endpoint.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/key/info" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.tools.keyInfo({});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.tools.key_info()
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

	result, err := cmc.Tools.KeyInfo(context.Background())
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
path: /v1/key/info
operationId: getV1KeyInfo
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Account_Info_-_Response_Model"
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
    Account_Info_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Account_Info_-_Response_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Account_Info_-_Response_Object:
      type: object
      description: Details about your API key are returned in this object.
      required:
        - plan
        - usage
      properties:
        plan:
          $ref: "#/components/schemas/plan"
        usage:
          $ref: "#/components/schemas/usage"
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
    plan:
      type: object
      description: Object containing rate limit and daily/monthly credit limit details for your API Key.
      required:
        - credit_limit_monthly
        - credit_limit_monthly_reset
        - credit_limit_monthly_reset_timestamp
        - rate_limit_minute
      properties:
        credit_limit_monthly:
          type: number
          description: The number of API credits that can be used each monthly period before receiving a HTTP 429 rate limit error. This limit is based on the API plan tier.
        credit_limit_monthly_reset:
          type: string
          description: A human readable countdown of when the API key monthly credit limit will reset back to 0.
        credit_limit_monthly_reset_timestamp:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the monthly credit limit will reset. This is based on your billing plan activation date for premium subscription based keys or calendar month UTC midnight for free Basic plan keys.
        rate_limit_minute:
          type: number
          description: The number of API calls that can be made within the same UTC minute before receiving a HTTP 429 rate limit error. This limit is based on the API plan tier.
    usage:
      type: object
      description: Object containing live usage details about your API Key.
      required:
        - current_minute
        - current_day
        - current_month
      properties:
        current_minute:
          $ref: "#/components/schemas/current_minute"
        current_day:
          $ref: "#/components/schemas/current_day"
        current_month:
          $ref: "#/components/schemas/current_month"
    current_minute:
      type: object
      description: Usage stats around the minute based rate limit.
      required:
        - requests_made
        - requests_left
      properties:
        requests_made:
          type: number
          description: The number of API calls that have been made in the current UTC minute.
        requests_left:
          type: number
          description: The number of remaining API calls that can be made in the current UTC minute before receiving a HTTP 429 rate limit error. This limit resets each UTC minute.
    current_day:
      type: object
      description: Usage stats around the daily API credit limit.
      required:
        - credits_used
      properties:
        credits_used:
          type: number
          description: The number of API credits used during the current daily period.
        credits_left:
          type: number
          description: The number of remaining API credits that can be used during the current daily period before receiving a HTTP 429 rate limit error. This limit resets at the end of each daily period.
    current_month:
      type: object
      description: Usage stats around the monthly API credit limit.
      required:
        - credits_used
      properties:
        credits_used:
          type: number
          description: The number of API credits used during the current monthly period.
        credits_left:
          type: number
          description: The number of remaining API credits that can be used during the current monthly period before receiving a HTTP 429 rate limit error. This limit resets at the end of each monthly period.
```
