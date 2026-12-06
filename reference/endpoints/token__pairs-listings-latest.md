## Documentation Index
Fetch the complete documentation index at: https://coinmarketcap.com/llms.txt
Use this file to discover all available pages before exploring further.

# Pairs Listings Latest

`GET /v4/dex/spot-pairs/latest`

[Back to Token endpoint index](https://coinmarketcap.com/api/documentation/pro-api-reference/token.md)

[Open this endpoint in interactive docs](https://coinmarketcap.com/api/documentation/pro-api-reference/token#pairs-listings-latest)

Returns a paginated list of all active dex spot pairs with latest market data. Use the "convert" option to return market values in multiple fiat and cryptocurrency conversions in the same call.

<Callout type="tip" title="Available with no API key">Call this endpoint keyless - no API key, no signup. Prefix the path with `/public-api`: `https://pro-api.coinmarketcap.com/public-api/v4/dex/spot-pairs/latest`. See the [Keyless Public API](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api) for the full list, rate limits, and examples.</Callout>

#### Code examples

cURL:

```bash
curl -G "https://pro-api.coinmarketcap.com/v4/dex/spot-pairs/latest" \
  --data-urlencode "network_slug=ethereum" \
  --data-urlencode "dex_slug=uniswap-v3" \
  --data-urlencode "limit=10" \
  -H "X-CMC_PRO_API_KEY: $CMC_PRO_API_KEY"
```

No API key? This endpoint also works keyless: call `https://pro-api.coinmarketcap.com/public-api/v4/dex/spot-pairs/latest` without the `X-CMC_PRO_API_KEY` header.

JavaScript / TypeScript, with the official SDK [`@coinmarketcap/sdk`](https://www.npmjs.com/package/@coinmarketcap/sdk) (`npm install @coinmarketcap/sdk`):

```typescript
import { CoinMarketCap } from "@coinmarketcap/sdk";

const cmc = new CoinMarketCap({
  apiKey: process.env.CMC_PRO_API_KEY,
});
// No API key? This endpoint also works with
// new CoinMarketCap({ environment: "public" })

const { data, error } = await cmc.api.token.spotPairsLatest({
  query: { network_slug: "ethereum", dex_slug: "uniswap-v3", limit: "10" },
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

result = cmc.token.spot_pairs_latest(
    network_slug="ethereum",
    dex_slug="uniswap-v3",
    limit="10",
)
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

	result, err := cmc.Token.SpotPairsLatest(context.Background(), &coinmarketcap.TokenSpotPairsLatestParams{
		NetworkSlug: coinmarketcap.String("ethereum"),
		DexSlug:     coinmarketcap.String("uniswap-v3"),
		Limit:       coinmarketcap.String("10"),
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
path: /v4/dex/spot-pairs/latest
operationId: getSpotPairsLatest
parameters:
  - name: network_id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap cryptocurrency network ids.
  - name: network_slug
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one or more comma-separated network names in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens). At least one id or slug is required.
  - name: dex_id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap dex exchange ids
  - name: dex_slug
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one or more comma-separated dex exchange names in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens). At least one id or slug is required.
  - name: base_asset_id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap cryptocurrency ids.
  - name: base_asset_symbol
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one or more comma-separated network symbol in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens).At least one id or slug is required.
  - name: base_asset_contract_address
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one base asset contract address in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens).At least one id or slug is required.
  - name: base_asset_ucid
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap cryptocurrency IDs.
  - name: quote_asset_id
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap cryptocurrency ids.
  - name: quote_asset_symbol
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one or more comma-separated network symbol in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens). At least one id or slug is required.
  - name: quote_asset_contract_address
    in: query
    required: false
    schema:
      type: string
    description: Alternatively, one quote asset contract address in URL friendly shorthand slug format (all lowercase, spaces replaced with hyphens). At least one id or slug is required.
  - name: quote_asset_ucid
    in: query
    required: false
    schema:
      type: string
    description: One or more comma-separated CoinMarketCap cryptocurrency IDs.
  - name: scroll_id
    in: query
    required: false
    schema:
      type: string
    description: After your initial query, the API responds with the initial set of results and a scroll_ids. To retrieve the next set of results, provide this scroll_id of the last JSON with your follow-up request. scroll_id is an alternative to traditional pagination techniques.
  - name: limit
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify the number of results to return. Use this parameter and the start parameter to determine your own pagination size.
  - name: liquidity_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum liquidity to filter results by.
  - name: liquidity_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum liquidity to filter results by.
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
  - name: no_of_transactions_24h_min
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of minimum 24h no. of transactions to filter results by.
  - name: no_of_transactions_24h_max
    in: query
    required: false
    schema:
      type: string
    description: Optionally specify a threshold of maximum 24h no. of transactions to filter results by.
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
  - name: sort
    in: query
    required: false
    schema:
      type: string
    description: |-
      Default:`"volume_24h"`
      Valid values:  `"volume_24h"` `"liquidity"` `"no_of_transactions_24h"` `"percent_change_24h"` // todo
      Sort the list of dex spot pairs by.
  - name: sort_dir
    in: query
    required: false
    schema:
      type: string
    description: |-
      Default:`"desc"`
      Valid values: `"desc"` `"asc"`
      The direction in which to order dex spot pairs against the specified sort.
  - name: aux
    in: query
    required: false
    schema:
      type: string
    description: |-
      Default:`""`
      Valid values: `"pool_created"` `"percent_pooled_base_asset"` `"num_transactions_24h"` `"pool_base_asset"` `"pool_quote_asset"` `"24h_volume_quote_asset"` `"total_supply_quote_asset"` `"total_supply_base_asset"` `"holders"` `"buy_tax"` `"sell_tax"` `"security_scan"` `"24h_no_of_buys"` `"24h_no_of_sells"` `"24h_buy_volume"` `"24h_sell_volume"`
      Optionally specify a comma-separated list of supplemental data fields to return.
  - name: reverse_order
    in: query
    required: false
    schema:
      type: string
    description: Pass true to invert the order of a spot pair. For example, a trading pair is set up as Token B/Token A in the contract and is commonly referred to as Token A/Token B. Using reverse_order would change the order to reflect the true Token B/Token A pairing as it exists in the pool.
  - name: convert_id
    in: query
    required: false
    schema:
      type: string
    description: "Optionally calculate market quotes by CoinMarketCap ID instead of symbol. This option is identical to convert outside of ID format. Ex: convert_id=1,2781 would replace convert=BTC,USD in your query. This parameter cannot be used when convert is used."
responses:
  "200":
    description: OK
    content:
      application/json:
        $ref: "#/components/schemas/V4_DEX_Spot_Pairs_Latest_-_Response_Model"
```

## Components

```yaml
components:
  schemas:
    V4_DEX_Spot_Pairs_Latest_-_Response_Model:
      type: object
      required:
        - data
      properties:
        data:
          type: array
          items:
            $ref: "#/components/schemas/DexSpotPairDTO"
        status:
          $ref: "#/components/schemas/API_Status_Object"
    DexSpotPairDTO:
      type: object
      properties:
        quote:
          type: array
          description: A map of market quotes in different currency conversions. The default map included is USD.
          items:
            $ref: "#/components/schemas/DexQuoteDTO"
        contract_address:
          type: string
          description: The unique contract address for this spot pair.
        name:
          type: string
          description: The name of this spot pair.
        base_asset_id:
          type:
            - string
            - "null"
          description: The id of this base asset in the spot pair.
        base_asset_ucid:
          type:
            - string
            - "null"
          description: The ucid of this base asset in the spot pair.
        base_asset_name:
          type: string
          description: The name of this base asset in the spot pair.
        base_asset_symbol:
          type: string
          description: The symbol of this base asset in the spot pair.
        base_asset_contract_address:
          type: string
          description: The contract addres of this base asset in the spot pair.
        quote_asset_id:
          type:
            - string
            - "null"
          description: The id of this quote asset in the spot pair.
        quote_asset_ucid:
          type:
            - string
            - "null"
          description: The ucid of this quote asset in the spot pair.
        quote_asset_name:
          type: string
          description: The name of this quote asset in the spot pair.
        quote_asset_symbol:
          type: string
          description: The symbol of this quote asset in the spot pair.
        quote_asset_contract_address:
          type: string
          description: The contract addresss of this quote asset in the spot pair.
        dex_id:
          type: string
          description: The id of this dex the spot pair is on.
        dex_slug:
          type: string
          description: The name of this dex the spot pair is on.
        network_id:
          type: string
          description: The id of the network the spot pair is on.
        network_slug:
          type: string
          description: The slug of the network the spot pair is on.
        last_updated:
          type: string
          format: date-time
          description: Timestamp (ISO 8601) of the last time this record was updated.
        created_at:
          type:
            - string
            - "null"
          format: date-time
          description: Timestamp (ISO 8601) when we started tracking this asset.
        num_transactions_24h:
          type: integer
          format: int64
          description: Number of transactions in past 24 hours
        holders:
          type: integer
          format: int64
          description: Number of holders of the asset
        24h_no_of_buys:
          type: integer
          format: int64
          description: Number of asset buys in the past 24 hours
        24h_no_of_sells:
          type: integer
          format: int64
          description: Number of asset sells in the past 24 hours
        pool_created:
          type: string
          format: date-time
          description: When the pool of the asset was created
        buy_tax:
          type: number
          format: bigdecimal
          description: Buy tax on the asset
        sell_tax:
          type: number
          format: bigdecimal
          description: Sell tax on the asset
        security_scan:
          type: array
          description: |-
            Security scan by Go+.

            All infomation and data relating to contract detection are based on public third party information. CoinMarketCap does not confirm or verify the accuracy or timeliness of such information and data.

            CoinMarketCap shall have no responsibility or liability for the accuracy of data, nor have the duty to review, confirm, verify or otherwise perform any inquiry or investigation as to the completeness, accuracy, sufficiency, integrity, reliability or timeliness of any such information or data provided.

            Only returned if passed in aux.
          items:
            $ref: "#/components/schemas/SecurityScanResult"
        pool_base_asset:
          type: number
          format: bigdecimal
          description: Base asset in the pool
        pool_quote_asset:
          type: number
          format: bigdecimal
          description: Quote asset in the pool
        percent_pooled_base_asset:
          type: number
          format: bigdecimal
          description: Percentage of the base asset in the pool
        24h_volume_quote_asset:
          type: number
          format: bigdecimal
          description: 24 hours volume of the quote asset
        total_supply_quote_asset:
          type: number
          format: bigdecimal
          description: Total supply of the quote asset
        total_supply_base_asset:
          type: number
          format: bigdecimal
          description: Total supply of the quote asset
        date_launched:
          type: string
          format: date-time
          description: Timestamp (ISO 8601) of the launch date for this exchange.
        scroll_id:
          type: string
          description: A unique identifier used to fetch the next batch of results from the next API related API call, if applicable. scroll_id is an alternative to traditional pagingation techniques.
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
    DexQuoteDTO:
      type: object
      description: A map of market quotes in different currency conversions. The default map included is USD.
      properties:
        price:
          type: number
          format: bigdecimal
          description: Price in the specified currency for this spot pair.
        liquidity:
          type: number
          format: bigdecimal
          description: Total liquidity available currently in the specified currency. This field will return null if not available.
        convert_id:
          type: string
          description: id of specified currency.
        price_by_quote_asset:
          type: number
          format: bigdecimal
          description: Price of the base asset in quote asset for this spot pair.
        last_updated:
          type: string
          format: date-time
          description: Timestamp (ISO 8601) of when the conversion currency's current value was referenced for this conversion.
        volume_24h:
          type: number
          format: bigdecimal
          description: Reported 24 hour volume in the specified spot pair in the specified currency.
        percent_change_price_1h:
          type: number
          format: bigdecimal
          description: 1 hour price change percentage in the specified spot pair in the specified currency.
        percent_change_price_24h:
          type: number
          format: bigdecimal
          description: 24 hour price change percentage in the specified spot pair in the specified currency.
        fully_diluted_value:
          type: number
          format: bigdecimal
          description: Fully Diluted Value = (Total Supply - Burned Supply) * Price. Returned in the specified currency.
        24h_buy_volume:
          type: number
          format: bigdecimal
          description: 24 hours buy volume of the asset
        24h_sell_volume:
          type: number
          format: bigdecimal
          description: 24 hours sell volume of the asset
    SecurityScanResult:
      type: object
      description: |-
        Security scan by Go+.

        All infomation and data relating to contract detection are based on public third party information. CoinMarketCap does not confirm or verify the accuracy or timeliness of such information and data.

        CoinMarketCap shall have no responsibility or liability for the accuracy of data, nor have the duty to review, confirm, verify or otherwise perform any inquiry or investigation as to the completeness, accuracy, sufficiency, integrity, reliability or timeliness of any such information or data provided.

        Only returned if passed in aux.
      properties:
        third_party:
          $ref: "#/components/schemas/SecurityScan3rdResult"
        aggregated:
          $ref: "#/components/schemas/SecurityScanAggregatedResult"
    SecurityScan3rdResult:
      type: object
      properties:
        open_source:
          type: boolean
        proxy:
          type: boolean
        mintable:
          type: boolean
        can_take_back_ownership:
          type: boolean
        owner_change_balance:
          type: boolean
        hidden_owner:
          type: boolean
        self_destruct:
          type: boolean
        external_call:
          type: boolean
        cannot_buy:
          type: boolean
        cannot_sell_all:
          type: boolean
        slippage_modifiable:
          type: boolean
        honeypot:
          type: boolean
        transfer_pausable:
          type: boolean
        blacklisted:
          type: boolean
        whitelisted:
          type: boolean
        in_dex:
          type: boolean
        anti_whale:
          type: boolean
        anti_whale_modifiable:
          type: boolean
        trading_cool_down:
          type: boolean
        personal_slippage_modifiable:
          type: boolean
        trust_list:
          type: boolean
        true_token:
          type: boolean
        airdrop_scam:
          type: boolean
    SecurityScanAggregatedResult:
      type: object
      properties:
        contract_verified:
          type: boolean
        honeypot:
          type: boolean
```
