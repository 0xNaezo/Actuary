## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Content Post Comments

`GET /v1/content/posts/comments`

[Back to Content endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/content.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/content#content-post-comments)

Returns comments of the CMC Community post.

**Cache / Update frequency:** Five Minutes
**Plan credit use:** 0 credit

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/content/posts/comments" \
  --data-urlencode "post_id=380369318" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.content.postsComments({
  query: { post_id: "380369318" },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.content.posts_comments(post_id="380369318")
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

	result, err := cmc.Content.PostsComments(context.Background(), &coinmarketcap.ContentPostsCommentsParams{
		PostID: "380369318",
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
path: /v1/content/posts/comments
operationId: getV1ContentPostsComments
parameters:
  - name: post_id
    in: query
    required: true
    schema:
      type: string
    description: "Required post ID. Example: 325670123"
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Content_Post_Comments_-_Response_Model"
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
    Content_Post_Comments_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Content_Post_Comments_-_Results_array"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Content_Post_Comments_-_Results_array:
      type: array
      description: Array of content objects.
      items:
        $ref: "#/components/schemas/Model_2"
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
    Model_2:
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
```
