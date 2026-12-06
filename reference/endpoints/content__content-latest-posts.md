## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Content Latest Posts

`GET /v1/content/posts/latest`

[Back to Content endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/content.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/content#content-latest-posts)

Returns the latest crypto-related posts from the CMC Community.

**Cache / Update frequency:** Five Minutes
**Plan credit use:** 0 credit

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/content/posts/latest" \
  --data-urlencode "id=1" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.content.postsLatest({
  query: { id: "1" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.content.posts_latest(id="1")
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

	result, err := cmc.Content.PostsLatest(context.Background(), &coinmarketcap.ContentPostsLatestParams{
		ID: coinmarketcap.String("1"),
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
path: /v1/content/posts/latest
operationId: getV1ContentPostsLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: "Optional one cryptocurrency CoinMarketCap ID. Example: 1027"
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one cryptocurrency slug. Example: "ethereum"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one cryptocurrency symbols. Example: "ETH"'
  - name: last_score
    in: query
    required: false
    schema:
      type: string
    description: "Optional. The score is given in the response for finding next batch posts. Example: 1662903634322"
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Content_Latest_Posts_-_Response_Model"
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
    Content_Latest_Posts_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Content_Top_Posts_-_Results"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Content_Top_Posts_-_Results:
      type: object
      description: Cntent objects.
      properties:
        list:
          $ref: "#/components/schemas/list"
        last_score:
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
    list:
      type: array
      items:
        $ref: "#/components/schemas/Model_4"
    Model_4:
      type: object
      required:
        - owner
      properties:
        post_id:
          type: string
        owner:
          $ref: "#/components/schemas/owner"
        text_content:
          type: string
        photos:
          $ref: "#/components/schemas/photos"
        comment_count:
          type: string
        like_count:
          type: string
        post_time:
          type: string
        currencies:
          $ref: "#/components/schemas/currencies"
        language_code:
          type: string
        comments_url:
          type: string
          description: Returns comments of the current post/comment
    owner:
      type: object
      properties:
        nickname:
          type: string
        avatar_url:
          type: string
    photos:
      type: array
      items:
        type: string
    currencies:
      type: array
      items:
        $ref: "#/components/schemas/Model_3"
    Model_3:
      type: object
      properties:
        id:
          type: number
        symbol:
          type: string
        slug:
          type: string
        assetType:
          type: string
          description: Type of this asset, for example `crypto`.
```
