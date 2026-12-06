## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Quotes Latest

`GET /v1/global-metrics/quotes/latest`

[Back to Global Metrics endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics#quotes-latest-3)

Returns the latest global cryptocurrency market metrics. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

- Basic
- Builder
- Startup
- Growth
- Professional
- Enterprise

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 5 minute.   
**Plan credit use:** 1 call credit per call and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v1/global-metrics/quotes/latest" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.globalMetrics.quotesLatest({});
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

result = cmc.global_metrics.globalmetrics_quotes_latest()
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

	result, err := cmc.GlobalMetrics.QuotesLatest(context.Background(), nil)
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
path: /v1/global-metrics/quotes/latest
operationId: getV1GlobalmetricsQuotesLatest
parameters:
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. A list of supported fiat options can be found [here](https://coinmarketcap.com/api/documentation/guides/standards-and-conventions). Each conversion is returned in its own "quote" object.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when `convert` is used."
responses:
  "200":
    description: Successful
    content:
      application/json:
        $ref: "#/components/schemas/Global_Metrics_Quotes_Latest_-_Response_Model"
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
    Global_Metrics_Quotes_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Global_Metrics_Quotes_Latest_-_Results_Object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Global_Metrics_Quotes_Latest_-_Results_Object:
      type: object
      description: Results object for your API call.
      required:
        - active_cryptocurrencies
        - total_cryptocurrencies
        - active_market_pairs
        - active_exchanges
        - total_exchanges
        - last_updated
        - quote
      properties:
        btc_dominance:
          type: number
          description: Bitcoin's market dominance percentage by market cap.
        eth_dominance:
          type: number
          description: Ethereum's market dominance percentage by market cap.
        active_cryptocurrencies:
          type: number
          description: Count of active cryptocurrencies tracked by CoinMarketCap. This includes all cryptocurrencies with a `listing_status` of "active" or "listed" as returned from our /cryptocurrency/map call.
        total_cryptocurrencies:
          type: number
          description: Count of all cryptocurrencies tracked by CoinMarketCap. This includes "inactive" `listing_status` cryptocurrencies.
        active_market_pairs:
          type: number
          description: Count of active market pairs tracked by CoinMarketCap across all exchanges.
        active_exchanges:
          type: number
          description: Count of active exchanges tracked by CoinMarketCap. This includes all exchanges with a `listing_status` of "active" or "listed" as returned by our /exchange/map call.
        total_exchanges:
          type: number
          description: Count of all exchanges tracked by CoinMarketCap. This includes "inactive" `listing_status` exchanges.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp of when this record was last updated.
        quote:
          $ref: "#/components/schemas/Global_Metrics_Quotes_Latest_-_Quote_map"
        eth_dominance_yesterday:
          type: number
          description: Ethereum's market dominance percentage by market cap as of yesterday.
        btc_dominance_yesterday:
          type: number
          description: Bitcoin's market dominance percentage by market cap as of yesterday.
        eth_dominance_24h_percentage_change:
          type: number
          description: Change in Ethereum's market dominance since yesterday, in percentage points.
        btc_dominance_24h_percentage_change:
          type: number
          description: Change in Bitcoin's market dominance since yesterday, in percentage points.
        defi_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all DeFi cryptocurrencies in USD.
        defi_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all DeFi cryptocurrencies in USD.
        defi_market_cap:
          type: number
          description: The sum of market caps for all DeFi cryptocurrencies in USD.
        defi_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour DeFi volume compared with the previous 24 hours.
        stablecoin_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all stablecoins in USD.
        stablecoin_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all stablecoins in USD.
        stablecoin_market_cap:
          type: number
          description: The sum of market caps for all stablecoins in USD.
        stablecoin_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour stablecoin volume compared with the previous 24 hours.
        derivatives_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all derivatives markets in USD.
        derivatives_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all derivatives markets in USD.
        derivatives_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour derivatives volume compared with the previous 24 hours.
        total_crypto_dex_currencies:
          type: integer
          description: Total number of DEX tokens tracked by CoinMarketCap.
        today_incremental_crypto_number:
          type: integer
          description: Number of new cryptocurrencies and DEX tokens tracked so far today (UTC).
        past_24h_incremental_crypto_number:
          type: integer
          description: Number of new cryptocurrencies and DEX tokens tracked in the past 24 hours.
        past_7d_incremental_crypto_number:
          type: integer
          description: Number of new cryptocurrencies and DEX tokens tracked in the past 7 days.
        past_30d_incremental_crypto_number:
          type: integer
          description: Number of new cryptocurrencies and DEX tokens tracked in the past 30 days.
        tracked_yearly_number:
          type: object
          description: The highest and lowest number of new cryptocurrencies and DEX tokens tracked in a single day over the past year.
          properties:
            maxIncrementalNumber:
              type: integer
              description: Highest number of new assets tracked in a single day.
            minIncrementalNumber:
              type: integer
              description: Lowest number of new assets tracked in a single day.
            maxIncrementalDate:
              type: string
              format: date-time
              description: Date (ISO 8601) of the day with the highest number.
            minIncrementalDate:
              type: string
              format: date-time
              description: Date (ISO 8601) of the day with the lowest number.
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
    Global_Metrics_Quotes_Latest_-_Quote_map:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      additionalProperties:
        $ref: "#/components/schemas/Global_Metrics_Quotes_Latest_-_Quote_object"
    Global_Metrics_Quotes_Latest_-_Quote_object:
      type: object
      description: A market quote in the currency conversion option.
      required:
        - total_market_cap
        - total_volume_24h
        - total_volume_24h_reported
        - altcoin_volume_24h
        - altcoin_volume_24h_reported
        - altcoin_market_cap
        - last_updated
      properties:
        total_market_cap:
          type: number
          description: The sum of all individual cryptocurrency market capitalizations in the requested currency.
        total_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume (as outlined in our methodology) for all cryptocurrencies in the requested currency.
        total_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all cryptocurrencies in the requested currency.
        altcoin_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume (as outlined in our methodology) for all cryptocurrencies excluding Bitcoin in the requested currency.
        altcoin_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all cryptocurrencies excluding Bitcoin in the requested currency.
        altcoin_market_cap:
          type: number
          description: The sum of all individual cryptocurrency market capitalizations excluding Bitcoin in the requested currency.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced.
        defi_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all DeFi cryptocurrencies in the requested currency.
        defi_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all DeFi cryptocurrencies in the requested currency.
        defi_market_cap:
          type: number
          description: The sum of market caps for all DeFi cryptocurrencies in the requested currency.
        defi_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour DeFi volume compared with the previous 24 hours.
        stablecoin_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all stablecoins in the requested currency.
        stablecoin_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all stablecoins in the requested currency.
        stablecoin_market_cap:
          type: number
          description: The sum of market caps for all stablecoins in the requested currency.
        stablecoin_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour stablecoin volume compared with the previous 24 hours.
        derivatives_volume_24h:
          type: number
          description: The sum of rolling 24 hour adjusted volume for all derivatives markets in the requested currency.
        derivatives_volume_24h_reported:
          type: number
          description: The sum of rolling 24 hour reported volume for all derivatives markets in the requested currency.
        derivatives_24h_percentage_change:
          type: number
          description: Percentage change in 24 hour derivatives volume compared with the previous 24 hours.
        total_market_cap_yesterday:
          type: number
          description: Total cryptocurrency market cap as of yesterday, in the requested currency.
        total_volume_24h_yesterday:
          type: number
          description: Total 24 hour volume as of yesterday, in the requested currency.
        total_market_cap_yesterday_percentage_change:
          type: number
          description: Percentage change in total market cap compared with yesterday.
        total_volume_24h_yesterday_percentage_change:
          type: number
          description: Percentage change in total 24 hour volume compared with yesterday.
```
