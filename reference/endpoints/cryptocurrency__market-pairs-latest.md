## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Market Pairs Latest

`GET /v2/cryptocurrency/market-pairs/latest`

[Back to Cryptocurrency endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/cryptocurrency#market-pairs-latest)

Lists all active market pairs that CoinMarketCap tracks for a given cryptocurrency or fiat currency. All markets with this currency as the pair base *or* pair quote will be returned. The latest price and volume information is returned for each market. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

**Please note**: This documentation relates to our updated V2 endpoint, which may be incompatible with our V1 versions. Documentation for deprecated endpoints can be found [the deprecated section](https://coinmarketcap.com/api/documentation/pro-api-reference/deprecated).

**Cache / Update frequency:** Every 1 minute.  
**Plan credit use:** 1 call credit per 250 market pairs returned (rounded up) and 1 call credit per `convert` option beyond the first.

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v2/cryptocurrency/market-pairs/latest" \
  --data-urlencode "id=1" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});

const { data, error } = await cmc.api.cryptocurrency.marketpairsLatest({
  query: { id: "1", limit: 10 },
});
if (error) throw error;
console.log(data);
```

Python, with the official SDK [`coinmarketcap-sdk`](https://pypi.org/project/coinmarketcap-sdk/) (`pip install coinmarketcap-sdk`):

```python
import os

from coinmarketcap import CoinMarketCap

cmc = CoinMarketCap(api_key=os.environ["CMC_PRO_API_KEY"])

result = cmc.cryptocurrency.marketpairs_latest(id="1", limit=10)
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

	result, err := cmc.Cryptocurrency.MarketpairsLatest(context.Background(), &coinmarketcap.CryptocurrencyMarketpairsLatestParams{
		ID:    coinmarketcap.String("1"),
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
path: /v2/cryptocurrency/market-pairs/latest
operationId: getV2CryptocurrencyMarketpairsLatest
parameters:
  - name: id
    in: query
    required: false
    schema:
      type: string
    description: 'A cryptocurrency or fiat currency by CoinMarketCap ID to list market pairs for. Example: "1"'
  - name: slug
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a cryptocurrency by slug. Example: "bitcoin"'
  - name: symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Alternatively pass a cryptocurrency by symbol. Fiat currencies are not supported by this field. Example: "BTC". A single cryptocurrency "id", "slug", *or* "symbol" is required.'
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
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
      enum:
        - asc
        - desc
    description: Optionally specify the sort direction of markets returned.
  - name: sort
    in: query
    required: false
    schema:
      type: string
      enum:
        - volume_24h_strict
        - cmc_rank
        - cmc_rank_advanced
        - effective_liquidity
        - market_score
        - market_reputation
    description: Optionally specify the sort order of markets returned. By default we return a strict sort on 24 hour reported volume. Pass `cmc_rank` to return a CMC methodology based sort where markets with excluded volumes are returned last.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a comma-separated list of supplemental data fields to return. Pass `num_market_pairs,category,fee_type,market_url,currency_name,currency_slug,price_quote,notice,cmc_rank,effective_liquidity,market_score,market_reputation` to include all auxiliary fields.
  - name: matched_id
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally include one or more fiat or cryptocurrency IDs to filter market pairs by. For example `?id=1&matched_id=2781` would only return BTC markets that matched: "BTC/USD" or "USD/BTC". This parameter cannot be used when `matched_symbol` is used.'
  - name: matched_symbol
    in: query
    required: false
    schema:
      type: string
    description: 'Optionally include one or more fiat or cryptocurrency symbols to filter market pairs by. For example `?symbol=BTC&matched_symbol=USD` would only return BTC markets that matched: "BTC/USD" or "USD/BTC". This parameter cannot be used when `matched_id` is used.'
  - name: category
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - spot
        - derivatives
        - otc
        - perpetual
    description: The category of trading this market falls under. Spot markets are the most common but options include derivatives and OTC.
  - name: fee_type
    in: query
    required: false
    schema:
      type: string
      enum:
        - all
        - percentage
        - no-fees
        - transactional-mining
        - unknown
    description: The fee type the exchange enforces for this market.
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
        $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Response_Model"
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
    Cryptocurrency_Market_Pairs_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Results_object"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    Cryptocurrency_Market_Pairs_Latest_-_Results_object:
      type: object
      description: Results of your query returned as an object.
      required:
        - id
        - name
        - symbol
        - market_pairs
      properties:
        id:
          type: integer
          description: The CoinMarketCap ID for this cryptocurrency.
          minimum: 1
        name:
          type: string
          description: The name of this cryptocurrency.
        symbol:
          type: string
          description: The symbol for this cryptocurrency.
        num_market_pairs:
          type: integer
          description: The number of active market pairs listed for this cryptocurrency. This number is filtered down to only matching markets if a `matched` parameter is used.
        market_pairs:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Market_Pairs_array"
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
    Cryptocurrency_Market_Pairs_Latest_-_Market_Pairs_array:
      type: array
      description: Array of all market pairs for this cryptocurrency.
      required:
        - Cryptocurrency Market Pairs Latest - Market Pair Info object
      items:
        $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Info_object"
    Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Info_object:
      type: object
      description: Market Pair info object.
      required:
        - exchange
        - market_pair_base
        - market_pair_quote
        - quote
      properties:
        exchange:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Exchange_Info_object"
        market_id:
          type: integer
          description: The CoinMarketCap ID for this market pair. This ID can reliably be used to identify this unique market as the ID never changes.
        market_pair:
          type: string
          description: 'The name of this market pair.  Example: "BTC/USD"'
        category:
          type: string
          description: The category of trading this market falls under. Spot markets are the most common but options include derivatives and OTC.
          enum:
            - spot
            - derivatives
            - otc
        fee_type:
          type: string
          description: The fee type the exchange enforces for this market.
          enum:
            - percentage
            - no-fees
            - transactional-mining
            - unknown
        market_url:
          type: string
          description: The URL to this market's trading page on the exchange if available. If not available the exchange's homepage URL is returned. *This field is only returned if requested through the `aux` request parameter.*
        quote:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Quote_object"
        market_pair_base:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Pair_Base_Currency_Info_object"
        market_pair_quote:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Pair_Base_Currency_Info_object_1"
        outlier_detected:
          type: integer
          description: 1 if this market pair has been flagged as an outlier, otherwise 0.
        exclusions:
          type:
            - array
            - "null"
          description: Reasons this market pair is excluded from aggregate calculations, if any.
          items:
            type: string
    Cryptocurrency_Market_Pairs_Latest_-_Exchange_Info_object:
      type: object
      description: Exchange details for this market pair.
      required:
        - id
        - slug
        - name
      properties:
        id:
          type: integer
          description: The id of the exchange this market pair is under.
        slug:
          type: string
          description: The slug of the exchange this market pair is under.
        name:
          type: string
          description: The name of the exchange this market pair is under.
        notice:
          type: string
          description: A [Markdown](https://commonmark.org/help/) formatted message outlining a condition that is impacting the availability of this exchange's market data or the secure use of the exchange, otherwise null. This may include a maintenance event on the exchange's end or CoinMarketCap's end, an alert about reported issues with withdrawls from this exchange, or another condition that may be impacting this exchange and it's markets. If present, this notice is also displayed in an alert banner at the top of the exchange's page on coinmarketcap.com. *This field is only returned if requested through the `aux` request parameter.*
    Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Quote_object:
      type: object
      description: Market Pair quotes object containing key->quote objects for each convert option requested. USD and "exchange_reported" are defaults.
      required:
        - exchange_reported
      additionalProperties:
        $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Quote"
      properties:
        exchange_reported:
          $ref: "#/components/schemas/Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Exchange_Reported_Quote"
    Cryptocurrency_Market_Pairs_Latest_-_Pair_Base_Currency_Info_object:
      type: object
      description: Base currency details object for this market pair.
      required:
        - currency_id
        - currency_symbol
        - exchange_symbol
        - currency_type
      properties:
        currency_id:
          type: integer
          description: The CoinMarketCap ID for the base currency in this market pair.
        currency_name:
          type: string
          description: The name of this cryptocurrency. *This field is only returned if requested through the `aux` request parameter.*
        currency_symbol:
          type: string
          description: The CoinMarketCap identified symbol for the base currency in this market pair.
        currency_slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name. *This field is only returned if requested through the `aux` request parameter.*
        exchange_symbol:
          type: string
          description: The exchange reported symbol for the base currency in this market pair. In most cases this is identical to CoinMarketCap's symbol but it may differ if the exchange uses an outdated or contentious symbol that contrasts with the majority of other markets.
        currency_type:
          type: string
          description: The currency type for the base currency in this market pair.
          enum:
            - cryptocurrency
            - fiat
    Cryptocurrency_Market_Pairs_Latest_-_Pair_Base_Currency_Info_object_1:
      type: object
      description: Quote (secondary) currency details object for this market pair.
      required:
        - currency_id
        - currency_symbol
        - exchange_symbol
        - currency_type
      properties:
        currency_id:
          type: integer
          description: The CoinMarketCap ID for the quote (secondary) currency in this market pair.
        currency_name:
          type: string
          description: The name of this cryptocurrency. *This field is only returned if requested through the `aux` request parameter.*
        currency_symbol:
          type: string
          description: The symbol for the quote (secondary) currency in this market pair.
        currency_slug:
          type: string
          description: The web URL friendly shorthand version of this cryptocurrency name. *This field is only returned if requested through the `aux` request parameter.*
        exchange_symbol:
          type: string
          description: The exchange reported symbol for the quote (secondary) currency in this market pair. In most cases this is identical to CoinMarketCap's symbol but it may differ if the exchange uses an outdated or contentious symbol that contrasts with the majority of other markets.
        currency_type:
          type: string
          description: The currency type for the quote (secondary) currency in this market pair.
          enum:
            - cryptocurrency
            - fiat
    Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Quote:
      type: object
      description: One or more market quotes where $key is the conversion currency requested, ex. USD
      required:
        - price
        - volume_24h
        - last_updated
      properties:
        price:
          type: number
          description: The lastest exchange reported price for this market pair converted into the requested convert currency.
        price_quote:
          type: number
          description: The latest exchange reported price in base units converted into the requested convert currency. *This field is only returned if requested through the `aux` request parameter.*
        volume_24h:
          type: number
          description: The latest exchange reported 24 hour rolling volume in quote units for this market pair converted into the requested convert currency.
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced for this conversion.
    Cryptocurrency_Market_Pairs_Latest_-_Market_Pair_Exchange_Reported_Quote:
      type: object
      description: A default exchange reported quote containing raw exchange reported values.
      required:
        - price
        - volume_24h_base
        - volume_24h_quote
        - last_updated
      properties:
        price:
          type: number
          description: The lastest exchange reported price for this market pair in quote currency units.
        volume_24h_base:
          type: number
          description: The latest exchange reported 24 hour rolling volume for this market pair in base cryptocurrency units.
        volume_24h_quote:
          type: number
          description: The latest exchange reported 24 hour rolling volume for this market pair in quote cryptocurrency units.
        effective_liquidity:
          type: string
        market_score:
          type: string
        market_reputation:
          type: string
        last_updated:
          type: string
          format: yyyy-MM-dd'T'HH:mm:ss.SSSZ
          description: Timestamp (ISO 8601) of the last time this market data was updated.
```
