## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Latest

`GET /v3/cryptocurrency/quotes/latest`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#quotes-latest)

Returns the latest market quote for 1 or more cryptocurrencies. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

**Please note**: This documentation relates to our updated V3 endpoint, which may be incompatible with our V2 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

- Basic
- Startup
- Builder
- Growth
- Professional
- Enterprise

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/quotes/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 15 to 25 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up) and 1 call credit per \`convert\` option beyond the first.  
   
***NOTE:** Use this endpoint to request the latest quote for specific cryptocurrencies. If you need to request all cryptocurrencies use `/v3/cryptocurrency/listings/latest` which is optimized for that purpose. The response data between these endpoints is otherwise the same.*

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/latest" \
  --data-urlencode "id=1,1027" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/quotes/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.quotesLatest({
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

result = cmc.cryptocurrency.quotes_latest(id="1,1027")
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

	result, err := cmc.Cryptocurrency.QuotesLatest(context.Background(), &coinmarketcap.CryptocurrencyQuotesLatestParams{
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
path: /v3/cryptocurrency/quotes/latest
operationId: getV3CryptocurrencyQuotesLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated cryptocurrency CoinMarketCap IDs.
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: Alternatively pass a comma-separated list of cryptocurrency slugs.
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: Alternatively pass one or more comma-separated cryptocurrency symbols.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes by CoinMarketCap ID instead of symbol.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return.
  - name: skip_invalid
    in: query
    required: false
    schema:
      type: string
    description: Pass true to relax request validation rules. When requesting records on multiple cryptocurrencies an error is returned if no match is found for 1 or more requested cryptocurrencies. If set to true, invalid lookups will be skipped allowing valid cryptocurrencies to still be returned.
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V3_Cryptocurrency_Quotes_Latest_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V3_Cryptocurrency_Quotes_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/CryptoQuoteV3DTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    CryptoQuoteV3DTO:
      type: object
      properties:
        id:
          type: integer
          format: int32
        name:
          type: string
        symbol:
          type: string
        slug:
          type: string
        platform:
          anyOf:
            - $ref: "#/components/schemas/Platform"
            - type: "null"
        quote:
          type: array
          items:
            $ref: "#/components/schemas/Quote"
        tags:
          type: array
          items:
            $ref: "#/components/schemas/CryptoTag"
        is_active:
          type: integer
          format: int32
        infinite_supply:
          type: boolean
        is_market_cap_included_in_calc:
          type: integer
          format: int32
        is_fiat:
          type: integer
          format: int32
        circulating_supply:
          type: number
          format: bigdecimal
          description: Circulating supply of the cryptocurrency
        total_supply:
          type: number
          format: bigdecimal
          description: Total supply of the cryptocurrency
        max_supply:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Maximum supply of the cryptocurrency
        date_added:
          type: string
        num_market_pairs:
          type: integer
          format: int32
        cmc_rank:
          type:
            - integer
            - "null"
          format: int32
        last_updated:
          type: string
        tvl_ratio:
          type:
            - number
            - "null"
          format: bigdecimal
          description: TVL to market cap ratio
        self_reported_circulating_supply:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Self-reported circulating supply
        self_reported_market_cap:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Self-reported market capitalization
        unlocked_circulating_supply:
          type: number
          format: bigdecimal
          description: Unlocked circulating supply
        unlocked_market_cap:
          type: number
          format: bigdecimal
          description: Unlocked market capitalization
        minted_market_cap:
          type: number
          description: Market cap calculated from the minted supply, in the requested currency.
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
    Platform:
      type: object
      properties:
        id:
          type: integer
          format: int32
        slug:
          type: string
        name:
          type: string
        symbol:
          type: string
        token_address:
          type: string
    Quote:
      type: object
      properties:
        id:
          type: integer
          format: int32
          description: Currency ID
        symbol:
          type: string
          description: Currency symbol
        price:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Current price in the specified currency
        volume_24h:
          type: number
          format: bigdecimal
          description: 24-hour trading volume
        cex_volume_24h:
          type: number
          format: bigdecimal
          description: 24-hour trading volume from centralized exchanges
        dex_volume_24h:
          type: number
          format: bigdecimal
          description: 24-hour trading volume from decentralized exchanges
        volume_24h_reported:
          type: number
          format: bigdecimal
          description: Reported 24-hour trading volume
        volume_7d:
          type: number
          format: bigdecimal
          description: 7-day trading volume
        volume_7d_reported:
          type: number
          format: bigdecimal
          description: Reported 7-day trading volume
        volume_30d:
          type: number
          format: bigdecimal
          description: 30-day trading volume
        volume_30d_reported:
          type: number
          format: bigdecimal
          description: Reported 30-day trading volume
        volume_change_24h:
          type: number
          format: bigdecimal
          description: 24-hour volume change percentage
        percent_change_1h:
          type: number
          format: bigdecimal
          description: 1-hour percentage change
        percent_change_24h:
          type: number
          format: bigdecimal
          description: 24-hour percentage change
        percent_change_7d:
          type: number
          format: bigdecimal
          description: 7-day percentage change
        percent_change_30d:
          type: number
          format: bigdecimal
          description: 30-day percentage change
        percent_change_60d:
          type: number
          format: bigdecimal
          description: 60-day percentage change
        percent_change_90d:
          type: number
          format: bigdecimal
          description: 90-day percentage change
        market_cap:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Current market capitalization
        market_cap_dominance:
          type: number
          format: bigdecimal
          description: Market cap dominance percentage
        fully_diluted_market_cap:
          type: number
          format: bigdecimal
          description: Fully diluted market capitalization
        minted_market_cap:
          type: number
          format: bigdecimal
          description: Minted market capitalization
        tvl:
          type:
            - number
            - "null"
          format: bigdecimal
          description: Total Value Locked
        market_cap_by_total_supply:
          type: number
          format: bigdecimal
          description: Market cap calculated by total supply
        last_updated:
          type: string
          description: Last updated timestamp
    CryptoTag:
      type: object
      properties:
        slug:
          type: string
        name:
          type: string
        category:
          type: string
```
