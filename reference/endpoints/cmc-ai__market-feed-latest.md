## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Market Feed Latest

`GET /v5/cmc-ai/latest`

[Back to CMC AI endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai#market-feed-latest)

Returns the CMC AI questions, answers, and top news from the CoinMarketCap homepage. Use it when you want a market briefing as structured data in a dashboard, terminal, or research product.

On the homepage these insights appear as the blue question pills above the cryptocurrency list. Some questions are a fixed template. Others are written for current market conditions and then go away.

- `fixed_question` is a stable template that stays in the rotation. Examples include "What are the trending narratives?", "Are altcoins outperforming Bitcoin?", and "What is the market sentiment?". The question text does not change. The answer is rewritten as the market moves.
- `trending_question` is a market-dependent question with no fixed template. The question itself appears and disappears with current conditions, for example a one-off prompt about a sudden sector rotation or a catalyst dominating discussion that week.
- `top_news` is a headline plus recap of a current story, for example "BTC stuck near $63K as US spot ETFs see $390M outflows". Headlines change as the news cycle changes.

This endpoint is market-wide. Coin-specific questions appear as blue pills below the charts on a Coin Detail Page. Use [/v5/cmc-ai/coins/latest](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai#coin-insights-latest) and [/v5/cmc-ai/coins/map](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-ai#cmc-ai-map) for those.

Refresh cadence:

- `fixed_question`: about every 30 minutes.
- `trending_question`: about every 30 minutes.
- `top_news`: about every 30 minutes.

Content is fetched from the database. This endpoint does not generate answers on request. Answers are English only.

- ~~Basic~~
- ~~Builder~~
- ~~Startup~~
- ~~Growth~~
- ~~Professional~~
- Enterprise

**Cache / Update frequency:** Responses may be up to 1 minute old. See the cadence list above for how often content is regenerated.  
**Plan credit use:** 1 call credit per request. Repeat calls that return the same content are not charged.  
**CMC equivalent page:** The blue question pills above the list on [coinmarketcap.com](https://coinmarketcap.com/).

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v5/cmc-ai/latest" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cmcAi.latest({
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

result = cmc.cmc_ai.latest(limit=10)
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

	result, err := cmc.CmcAi.Latest(context.Background(), &coinmarketcap.CmcAiLatestParams{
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
path: /v5/cmc-ai/latest
operationId: getV5CmcAiLatest
parameters:
  - name: type
    in: query
    required: false
    schema:
      type: string
    description: "Optionally filter by insight type. Comma-separated. Allowed: `fixed_question`, `trending_question`, `top_news`. Example: `top_news` or `fixed_question,trending_question`."
  - name: sources_limit
    in: query
    required: false
    schema:
      type: integer
    description: Max source URLs to return per insight. Default 10, max 100. Pass `0` to return an empty `sources[]` while still populating `sources_count`.
  - name: start
    in: query
    required: false
    schema:
      type: integer
    description: 1-based offset of the paginated list to return.
  - name: limit
    in: query
    required: false
    schema:
      type: integer
    description: Number of results to return. Use with `start` to page through the list. Default 100, max 250.
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/CMC_AI_Latest_-_Response_Model"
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
    CMC_AI_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/CMC_AI_Latest_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    CMC_AI_Latest_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      properties:
        insights:
          type: array
          description: Insight objects. Never a bare array at `data`.
          items:
            $ref: "#/components/schemas/CMC_AI_Insight_object"
        total_size:
          type: integer
          description: Total matching insights across all pages. Placed after the `insights[]` array.
        has_more:
          type: boolean
          description: "`true` if more insights exist beyond this page, else `false`. Placed after the `insights[]` array."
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
    CMC_AI_Insight_object:
      type: object
      description: "A single CMC AI insight: a fixed question, a trending question, or a top-news headline, plus its generated answer and sources."
      required:
        - type
        - title
        - answer_id
        - question_key
        - answer
        - sources
        - sources_count
        - sources_truncated
        - generated_at
      properties:
        type:
          type: string
          description: Insight type. One of `fixed_question`, `trending_question`, `top_news`. Never empty.
          enum:
            - fixed_question
            - trending_question
            - top_news
        title:
          type: string
          description: "Display text: the question for `fixed_question`, the headline for `trending_question` and `top_news`. Never empty."
        answer_id:
          type: string
          description: 24-character hex id for this generated answer. Changes on regeneration, so a caller can detect content that needs re-translation. For `trending_question` and `top_news` it is also the item id. Never empty.
        question_key:
          type:
            - string
            - "null"
          description: "Stable semantic key for the question template. Set for `fixed_question`, `null` for `trending_question` and `top_news`. Market-level keys (on `/v5/cmc-ai/latest`): `altcoin_performance`, `trending_narratives`, `bullish_momentum`, `upcoming_events`, `market_sentiment`, `kol_discussion`. Coin-level keys (on `/v5/cmc-ai/coins/latest`): `price_up`, `price_down`, `future_price`, `sentiment`, `latest_news`, `overview`, `roadmap`, `codebase`. `price_up` and `price_down` are mutually exclusive."
          enum:
            - price_up
            - price_down
            - future_price
            - sentiment
            - latest_news
            - overview
            - roadmap
            - codebase
            - altcoin_performance
            - trending_narratives
            - bullish_momentum
            - upcoming_events
            - market_sentiment
            - kol_discussion
            - null
        answer:
          $ref: "#/components/schemas/CMC_AI_Answer_object"
        sources:
          type: array
          description: Source references, capped by `sources_limit`. May be empty.
          items:
            $ref: "#/components/schemas/CMC_AI_Source_object"
        sources_count:
          type: integer
          description: True total sources for this insight, before `sources_limit` is applied.
        sources_truncated:
          type: boolean
          description: "`true` if `sources[]` has fewer entries than `sources_count`."
        generated_at:
          type: string
          format: date-time
          description: ISO 8601 UTC time the answer was generated. Never empty.
    CMC_AI_Answer_object:
      type: object
      description: Two-section markdown answer, split from the stored blob using the same TLDR detection as the CoinMarketCap front end. No other edits are applied.
      required:
        - tldr
        - body
      properties:
        tldr:
          type: string
          description: TLDR section as markdown, returned as the model produced it.
        body:
          type: string
          description: Everything after the TLDR (Deep Dive, Conclusion) as markdown, as the model produced it.
    CMC_AI_Source_object:
      type: object
      description: A canonical source URL for an insight. The only field on a source object.
      required:
        - url
      properties:
        url:
          type: string
          description: Canonical full source URL. Tracking params are stripped; `twitter.com` is normalised to `x.com`.
```
