# CoinMarketCap MCP for Windsurf

Use the CoinMarketCap MCP server in Windsurf to give Cascade access to live crypto prices, market data, technical analysis, and more.

## Setup

1. **Get your API key**

   Sign up or log in at [pro.coinmarketcap.com](https://pro.coinmarketcap.com/login) to get your API key.

1. **Open MCP configuration**

   Navigate to **Windsurf Settings > MCP Servers** or open the MCP configuration file directly.

1. **Add the CoinMarketCap MCP server**

   Add the following to your MCP configuration:

   ```json
   {
     "mcpServers": {
       "cmc-mcp": {
         "url": "https://mcp.coinmarketcap.com/mcp",
         "headers": {
           "X-CMC-MCP-API-KEY": "your-api-key"
         }
       }
     }
   }
   ```

   Replace `your-api-key` with your actual CoinMarketCap API key.

1. **Verify the connection**

   Open Cascade and ask: **"What tools do you have available?"**

   You should see CoinMarketCap tools listed, such as `search_cryptos`, `get_crypto_quotes_latest`, and `get_global_metrics_latest`.

## Install Skills (optional)

Install CoinMarketCap skills for structured market analysis and token research workflows:

```bash
npx skills add https://github.com/coinmarketcap-official/skills-for-ai-agents-by-CoinMarketCap
```

This adds skills for [market reports](https://coinmarketcap.com/api/documentation/ai-agent-hub/skills/market-report), [crypto research](https://coinmarketcap.com/api/documentation/ai-agent-hub/skills/crypto-research), and [API integration](https://coinmarketcap.com/api/documentation/ai-agent-hub/skills/cmc-api-crypto).

## What you can do

Once connected, ask Cascade things like:

- "What's the current price of Bitcoin?"
- "Generate a daily crypto market report"
- "Do due diligence on Arbitrum"
- "What are today's biggest gainers?"
- "Build me a price alert script using the CMC API"
- "Compare trading volume across top exchanges"
