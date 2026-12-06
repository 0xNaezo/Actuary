## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Content Latest

`GET /v1/content/latest`

[Back to Content endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/content.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/content#content-latest)

Returns a paginated list of content pulled from CMC News/Headlines and Alexandria articles.

**Cache / Update frequency:** Five Minutes
**Plan credit use:** 0 credit

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/content/latest" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.content.latest({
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

result = cmc.content.latest(limit=10)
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

	result, err := cmc.Content.Latest(context.Background(), &coinmarketcap.ContentLatestParams{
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
path: /v1/content/latest
operationId: getV1ContentLatest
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
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally pass a comma-separated list of CoinMarketCap cryptocurrency IDs. Example: "1,1027"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally pass a comma-separated list of cryptocurrency slugs. Example: "bitcoin,ethereum"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally pass a comma-separated list of cryptocurrency symbols. Example: "BTC,ETH". Optionally pass "id" *or* "slug" *or* "symbol" is required for this request.'
  - name: news_type
    in: query
    required: false
    schema:
      type: string
    description: "Optionally specify a comma-separated list of supplemental data fields: `news`, `community`, or `alexandria` to filter news sources. Pass `all` or leave it blank to include all news types."
  - name: content_type
    in: query
    required: false
    schema:
      type: string
    description: "Optionally specify a comma-separated list of supplemental data fields: `news`, `video`, or `audio` to filter news's content. Pass `all` or leave it blank to include all content types."
  - name: category
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally pass a comma-separated list of categories. Example: "GameFi,NFT".'
  - name: language
    in: query
    required: false
    schema:
      type: string
      enum:
        - en
        - zh
        - zh-tw
        - de
        - id
        - ja
        - ko
        - es
        - th
        - tr
        - vi
        - ru
        - fr
        - nl
        - ar
        - pt-br
        - hi
        - pl
        - uk
        - fil-rph
        - it
    description: 'Optionally pass a language code. Example: "en". If not specified the default value is "en".'
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Content_Latest_-_Response_Model"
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
    Content_Latest_-_Response_Model:
      type: object
      required:
        - data
        - status
      properties:
        data:
          $ref: "#/components/schemas/Content_Latest_-_Results_array"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Content_Latest_-_Results_array:
      type: array
      description: Array of content objects.
      items:
        $ref: "#/components/schemas/Model_1"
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
    Model_1:
      type: object
      properties:
        cover:
          type: string
        title:
          type: string
        subtitle:
          type: string
        source_name:
          type: string
        source_url:
          type: string
        type:
          type: string
        assets:
          $ref: "#/components/schemas/assets_array"
        created_at:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the time this was created.
        released_at:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the time this was released.
        language:
          type: string
          description: Language code of this content item, for example `en`.
        news_type:
          type: string
          description: Type of this content item, for example `news`. Matches the `news_type` filter.
    assets_array:
      type: array
      items:
        $ref: "#/components/schemas/assets"
    assets:
      type: object
      required:
        - id
        - name
        - symbol
        - slug
      properties:
        id:
          type: integer
          description: The unique CoinMarketCap ID for this cryptocurrency.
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
