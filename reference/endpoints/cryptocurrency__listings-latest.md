## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Listings Latest

`GET /v3/cryptocurrency/listings/latest`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#listings-latest)

Returns a paginated list of all active cryptocurrencies with latest market data. The default "market_cap" sort returns cryptocurrency in order of CoinMarketCap's market cap rank (as outlined in [our methodology](https://coinmarketcap.com/methodology/)) but you may configure this call to order by another market ranking field. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

You may sort against any of the following:  
**market_cap**: CoinMarketCap's market cap rank as outlined in [our methodology](https://coinmarketcap.com/methodology/).  
**market_cap_strict**: A strict market cap sort (latest trade price x circulating supply).  
**name**: The cryptocurrency name.  
**symbol**: The cryptocurrency symbol.  
**date_added**: Date cryptocurrency was added to the system.  
**price**: latest average trade price across markets.  
**circulating_supply**: approximate number of coins currently in circulation.  
**total_supply**: approximate total amount of coins in existence right now (minus any coins that have been verifiably burned).  
**max_supply**: our best approximation of the maximum amount of coins that will ever exist in the lifetime of the currency.  
**num_market_pairs**: number of market pairs across all exchanges trading each currency.  
**market_cap_by_total_supply_strict**: market cap by total supply.  
**volume_24h**: rolling 24 hour adjusted trading volume.  
**volume_7d**: rolling 24 hour adjusted trading volume.  
**volume_30d**: rolling 24 hour adjusted trading volume.  
**percent_change_1h**: 1 hour trading price percentage change for each currency.  
**percent_change_24h**: 24 hour trading price percentage change for each currency.  
**percent_change_7d**: 7 day trading price percentage change for each currency.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

**Cache / Update frequency:** Every 15 seconds.  
**Plan credit use:** 1 call credit per 250 cryptocurrencies returned (rounded up) and 1 call credit per \`convert\` option beyond the first.
  
***NOTE:** Use this endpoint if you need a sorted and paginated list of all cryptocurrencies. If you want to query for market data on a few specific cryptocurrencies use `/v3/cryptocurrency/quotes/latest` which is optimized for that purpose. The response data between these endpoints is otherwise the same.*

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v3/cryptocurrency/listings/latest" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.cryptocurrency.listingsLatest({
  query: { limit: "10" },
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

result = cmc.cryptocurrency.listings_latest(limit="10")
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

	result, err := cmc.Cryptocurrency.ListingsLatest(context.Background(), &coinmarketcap.CryptocurrencyListingsLatestParams{
		Limit: coinmarketcap.String("10"),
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
path: /v3/cryptocurrency/listings/latest
operationId: getV3CryptocurrencyListingsLatest
parameters:
  - name: start
    in: query
    required: false
    schema:
      type: string
    description: Optionally offset the start (1-based index) of the paginated list of items to return.
  - name: limit
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify the number of results to return. Use this parameter and the \"start\" parameter to determine your own pagination size.
  - name: price_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum USD price to filter results by.
  - name: price_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum USD price to filter results by.
  - name: market_cap_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum market cap to filter results by.
  - name: market_cap_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum market cap to filter results by.
  - name: volume_24h_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum 24 hour USD volume to filter results by.
  - name: volume_24h_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum 24 hour USD volume to filter results by.
  - name: circulating_supply_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum circulating supply to filter results by.
  - name: circulating_supply_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum circulating supply to filter results by.
  - name: percent_change_24h_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum 24 hour percent change to filter results by.
  - name: percent_change_24h_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum 24 hour percent change to filter results by.
  - name: convert
    in: query
    required: false
    schema:
      type: string
    description: Optionally calculate market quotes in up to 120 currencies at once by passing a comma-separated list of cryptocurrency or fiat currency symbols. Each additional convert option beyond the first requires an additional call credit. Each conversion is returned in its own "quote" object.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to `convert` outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when `convert` is used."
  - name: sort
    in: query
    required: false
    schema:
      type: string
    description: What field to sort the list of cryptocurrencies by.
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
    description: The direction in which to order cryptocurrencies against the specified sort.
  - name: cryptocurrency_type
    in: query
    required: false
    schema:
      type: string
    description: The type of cryptocurrency to include.
  - name: tag
    in: query
    required: false
    schema:
      type: string
    description: The tag of cryptocurrency to include.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass num_market_pairs,cmc_rank,date_added,tags,platform,max_supply,circulating_supply,total_supply,market_cap_by_total_supply,volume_24h_reported,volume_7d,volume_7d_reported,volume_30d,volume_30d_reported,is_market_cap_included_in_calc to include all auxiliary fields.
responses:
  "200":
    description: OK
    content:
      application/json:
        type: object
  errors:
    - 400
    - 401
    - 403
    - 429
    - 500
```
