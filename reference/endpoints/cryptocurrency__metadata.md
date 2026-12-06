## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Metadata

`GET /v2/cryptocurrency/info`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#metadata)

Returns all static metadata available for one or more cryptocurrencies. This information includes details like logo, description, official website URL, social links, and links to a cryptocurrency's technical documentation.

**Please note**: This documentation relates to our updated V2 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

- Basic
- Startup
- Builder
- Growth
- Professional
- Enterprise

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v2/cryptocurrency/info`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Static data is updated only as needed, every 30 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up).

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/cryptocurrency/info" \
  --data-urlencode "id=1,1027" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v2/cryptocurrency/info` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.info({
  query: { id: "1,1027" },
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

result = cmc.cryptocurrency.info(id="1,1027")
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

	result, err := cmc.Cryptocurrency.Info(context.Background(), &coinmarketcap.CryptocurrencyInfoParams{
		ID: coinmarketcap.String("1,1027"),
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
path: /v2/cryptocurrency/info
operationId: getV2CryptocurrencyInfo
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'One or more comma-separated CoinMarketCap cryptocurrency IDs. Example: "1,2"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a comma-separated list of cryptocurrency slugs. Example: "bitcoin,ethereum"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass one or more comma-separated cryptocurrency symbols. Example: "BTC,ETH". At least one "id" *or* "slug" *or* "symbol" is required for this request. Please note that starting in the v2 endpoint, due to the fact that a symbol is not unique, if you request by symbol each data response will contain an array of objects containing all of the coins that use each requested symbol. The v1 endpoint will still return a single object, the highest ranked coin using that symbol.'
  - name: address
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass in a contract address. Example: "0xc40af1e4fecfa05ce6bab79dcd8b373d2e436c4e"'
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: boolean
    description: Pass `true` to relax request validation rules. When requesting records on multiple cryptocurrencies an error is returned if any invalid cryptocurrencies are requested or a cryptocurrency does not have matching records in the requested timeframe. If set to true, invalid lookups will be skipped allowing valid cryptocurrencies to still be returned.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `urls,logo,description,tags,platform,date_added,notice,status` to include all auxiliary fields.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Cryptocurrencies_Info_-_Response_Model"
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
    Cryptocurrencies_Info_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_Info_-_Results_map"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Info_-_Results_map:
      type: object
      description: One entry per cryptocurrency requested. Requests by `id`, `slug` or `address` are keyed by cryptocurrency ID, and requests by `symbol` are keyed by symbol.
      additionalProperties:
        description: On the v2 endpoint, requests by `symbol` return an array of objects for each symbol, because more than one cryptocurrency can share a symbol. Requests by `id` or `slug` return a single object.
        oneOf:
          - $ref: "#/components/schemas/Cryptocurrencies_Info_-_Cryptocurrency_object._Please_note_this_will_be_wrapped_in_an_array_if_you_request_by_symbol_using_the_v2_endpoint."
          - type: array
            items:
              $ref: "#/components/schemas/Cryptocurrencies_Info_-_Cryptocurrency_object._Please_note_this_will_be_wrapped_in_an_array_if_you_request_by_symbol_using_the_v2_endpoint."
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
    Cryptocurrencies_Info_-_Cryptocurrency_object._Please_note_this_will_be_wrapped_in_an_array_if_you_request_by_symbol_using_the_v2_endpoint.:
      type: object
      description: A results object for each cryptocurrency requested. The map key being the id/symbol used in the request.
      required:
        - id
        - name
        - symbol
        - category
        - slug
        - logo
        - description
        - date_added
        - tags
        - platform
        - urls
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
        category:
          type: string
          description: The category for this cryptocurrency.
          enum:
            - coin
            - token
        slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name.
        logo:
          type: string
          description: 'Link to a CoinMarketCap hosted logo png for this cryptocurrency. 64px is default size returned. Replace "64x64" in the image path with these alternative sizes: 16, 32, 64, 128, 200'
        description:
          type: string
          description: A CoinMarketCap supplied brief description of this cryptocurrency. This field will return null if a description is not available.
        date_added:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was added to CoinMarketCap.
        date_launched:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when this cryptocurrency was launched.
        notice:
          type: string
          description: A [Markdown](https://commonmark.org/help/) formatted notice that may highlight a significant event or condition that is impacting the cryptocurrency or how it is displayed, otherwise null. A notice may highlight a recent or upcoming mainnet swap, symbol change, exploit event, or known issue with a particular exchange or market, for example. If present, this notice is also displayed in an alert banner at the top of the cryptocurrency's page on coinmarketcap.com.
        tags:
          anyOf:
            - $ref: "#/components/schemas/tags_1"
            - type: "null"
        platform:
          $ref: "#/components/schemas/platform"
        self_reported_circulating_supply:
          type:
            - number
            - "null"
          description: The self reported number of coins circulating for this cryptocurrency.
        self_reported_market_cap:
          type:
            - number
            - "null"
          description: The self reported market cap for this cryptocurrency.
        self_reported_tags:
          $ref: "#/components/schemas/self_reported_tags"
        infinite_supply:
          type: boolean
          description: The cryptocurrency is known to have an infinite supply.
        urls:
          $ref: "#/components/schemas/Cryptocurrencies_Info_-_URLs_object"
        subreddit:
          type: string
          description: Name of the project's subreddit, if any.
        twitter_username:
          type: string
          description: The project's X (Twitter) username, if any.
        tag-names:
          type:
            - array
            - "null"
          description: Names of the tags in `tags`, in the same order.
          items:
            type: string
        tag-groups:
          type:
            - array
            - "null"
          description: Group of each tag in `tags`, in the same order. For example `ALGORITHM`, `CATEGORY` or `PLATFORM`.
          items:
            type: string
        contract_address:
          type: array
          description: Contract addresses of this cryptocurrency on each platform it is deployed on.
          items:
            type: object
            properties:
              contract_address:
                type: string
                description: Token contract address on this platform.
              platform:
                type: object
                description: The platform this contract address belongs to.
                properties:
                  name:
                    type: string
                    description: Platform name.
                  coin:
                    type: object
                    description: The platform's native cryptocurrency.
                    properties:
                      id:
                        type: string
                        description: CoinMarketCap ID of the platform's native cryptocurrency.
                      name:
                        type: string
                        description: Name of the platform's native cryptocurrency.
                      symbol:
                        type: string
                        description: Symbol of the platform's native cryptocurrency.
                      slug:
                        type: string
                        description: URL-friendly slug of the platform's native cryptocurrency.
    tags_1:
      type: array
      description: Tags associated with this cryptocurrency.
      items:
        type: string
    platform:
      type:
        - object
        - "null"
      description: Metadata about the parent cryptocurrency platform this cryptocurrency belongs to if it is a token, otherwise null.
      required:
        - id
        - name
        - symbol
        - slug
        - token_address
      properties:
        id:
          type:
            - integer
            - string
          description: The unique CoinMarketCap ID for the parent platform cryptocurrency.
        name:
          type: string
          description: The name of the parent platform cryptocurrency.
        symbol:
          type: string
          description: The ticker symbol for the parent platform cryptocurrency.
        slug:
          type: string
          description: The web URL friendly shorthand version of the parent platform cryptocurrency name.
        token_address:
          type: string
          description: The token address on the parent platform cryptocurrency.
    self_reported_tags:
      type: array
      description: Array of self reported tags associated with this cryptocurrency.
      items:
        type: string
    Cryptocurrencies_Info_-_URLs_object:
      type: object
      description: An object containing various resource URLs for this cryptocurrency.
      required:
        - website
        - technical_doc
        - explorer
        - source_code
        - message_board
        - chat
        - announcement
        - reddit
        - twitter
      properties:
        website:
          $ref: "#/components/schemas/website"
        technical_doc:
          $ref: "#/components/schemas/technical_doc"
        explorer:
          $ref: "#/components/schemas/explorer"
        source_code:
          $ref: "#/components/schemas/source_code"
        message_board:
          $ref: "#/components/schemas/message_board"
        chat:
          $ref: "#/components/schemas/chat"
        announcement:
          $ref: "#/components/schemas/announcement"
        reddit:
          $ref: "#/components/schemas/reddit"
        twitter:
          $ref: "#/components/schemas/twitter"
        facebook:
          type: array
          description: Facebook links for this cryptocurrency.
          items:
            type: string
    website:
      type: array
      description: Array of website URLs.
      items:
        type: string
    technical_doc:
      type: array
      description: Array of white paper or technical documentation URLs.
      items:
        type: string
    explorer:
      type: array
      description: Array of block explorer URLs.
      items:
        type: string
    source_code:
      type: array
      description: Array of source code URLs.
      items:
        type: string
    message_board:
      type: array
      description: Array of message board URLs.
      items:
        type: string
    chat:
      type: array
      description: Array of chat service URLs.
      items:
        type: string
    announcement:
      type: array
      description: Array of announcement URLs.
      items:
        type: string
    reddit:
      type: array
      description: Array of Reddit community page URLs.
      items:
        type: string
    twitter:
      type: array
      description: Array of official twitter profile URLs.
      items:
        type: string
```
