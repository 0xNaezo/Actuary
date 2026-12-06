# Build with CMC: API Hackathon, Round 2 — бриф для разработки

Собрано 6 декабря 2026. Источники: страница хакатона на coinmarketcap.com, DoraHacks (Detail и Tracks), документация CMC API (`llms.txt`, `llms-full.txt` и все страницы эндпоинтов), страница тарифов, итоги Round 1.
Сырые доки лежат в [`reference/`](reference/) — см. раздел 10.

---

## 1. Главное за 30 секунд

- **Дедлайн: ср 9 декабря 2026, 23:59 UTC** (на DoraHacks отображается как 2026/12/10 00:00). На момент сбора осталось около 3,5 дня.
- Судейство 10–25 декабря, итоги 30 декабря.
- Сабмит на DoraHacks: https://dorahacks.io/hackathon/coinmarketcap-api-202611 (Q&A: `/qa`, треки: `/tracks`).
- Нужен **публичный GitHub-репозиторий, рабочее демо (ссылка или видео), пост в X с #BuildwithCMC** и явный список эндпоинтов с доказательством реального вызова.
- Каждому участнику дают **Startup tier** (450K кредитов в месяц, 600 запросов в минуту) на его собственный ключ. Его нужно запросить через регистрацию на DoraHacks (раздел 4).
- **Часть эндпоинтов, которые сами организаторы рекомендуют в описании треков, на Startup недоступна** (market pairs, exchange listings). Подробности в разделе 6.
- Около 90 зарегистрированных хакеров. В Round 1 было 109 проектов, 104 репозитория и 89 демо.

---

## 2. Обязательное содержимое сабмита (чеклист)

- [ ] Публичный репозиторий на GitHub (приватный не засчитывается).
- [ ] Рабочее демо: задеплоенная ссылка **или** запись экрана с работающим приложением.
- [ ] Пост в X/Twitter со ссылкой на сабмит в DoraHacks, демо-видео и хэштегом **#BuildwithCMC**. URL поста вставить в форму сабмита. На DoraHacks отдельно сказано: «Portray CMC-API in a positive light».
- [ ] Явный список использованных эндпоинтов CMC API.
- [ ] Видимое доказательство реального вызова API: код **и** ответ.
- [ ] Короткая заметка о том, что API позволил сделать и где он мешал (API feedback).
- [ ] Выбран ровно один трек.
- [ ] **Ключа нет в репозитории.** Если ключ попадёт в публичный репо, попросят его ротировать, и это снизит оценку за code quality. Держать в `.env`, добавить `.env` в `.gitignore`, положить `.env.example`.

---

## 3. Треки и критерии оценки

Каждый трек оценивается из 100 баллов. Общая схема: **Работает ли (30) · Полезность (25) · Интересное использование API (20) · Качество кода и документация (15) · Презентация (10)**. Критерий на 25 баллов в каждом треке свой:

| Трек | Что строить | Рекомендуемые эндпоинты (по словам организаторов) | Критерий на 25 баллов |
|---|---|---|---|
| **Markets and Trading Tools** | Скринеры, алерт-боты, сканеры, трекеры портфеля и PnL, утилиты для бэктеста — всё, что превращает рыночные данные в решение | listings, quotes, OHLCV historical, derivatives, liquidations, exchange data | Польза для реального трейдера или инвестора |
| **AI Agents and Automation** | MCP-интеграции, инструменты для агентов, research-ассистенты, автоматизации, чат-боты на живых данных | quotes, global metrics, trending, categories и всё, что нужно агенту | **Делает ли агент то, чего нельзя получить одним вызовом API** |
| **Data and Visualisation** | Дашборды, сравнительный анализ, инструменты исследования, визуализации | historical quotes, OHLCV, global metrics, categories, DEX pairs, exchange listings | **Показывает ли что-то действительно неочевидное.** Вместо code quality здесь 15 баллов за «Craft and clarity of the output» |
| **Real World Assets** | Скринеры RWA, обозреватели эмитентов, сравнение токенизированного актива с базовым, портфель crypto + tokenised TradFi | RWA ID map, RWA info, RWA list, RWA quotes latest, RWA market pairs, issuers list, single issuer | Польза для того, кто отслеживает токенизированные активы |

Треки нейтральны к блокчейнам: выбирать сеть не нужно.

---

## 4. Как получить Startup-ключ

1. Создать бесплатный аккаунт CMC API на https://coinmarketcap.com/api (ключ появится в дашборде https://pro.coinmarketcap.com).
2. Зарегистрироваться на хакатон в DoraHacks. Форма спрашивает email **от аккаунта CoinMarketCap** — он должен совпадать с email аккаунта CMC, а не с email на DoraHacks.
3. Аккаунт апгрейдится до Startup на тот же самый ключ.
4. Доступ действует до закрытия сабмитов, потом ключ возвращается на бесплатный Basic.
5. Проверить, что апгрейд применился: `GET /v1/key/info` (показывает план и расход кредитов).

---

## 5. Правила и призы

- От 18 лет. Соло или команда до 4 человек. Открыто для всего мира.
- Работа должна быть сделана для этого хакатона. Существующий проект допускается, только если интеграция с CMC новая и явно обозначена.
- AI-ассистенты и open source можно использовать без декларации.
- Можно подавать несколько сабмитов, но приз — один на человека или команду.
- Ключ нельзя передавать, публиковать или перепродавать. Использовать свой ключ, выданный через регистрацию.
- CMC может показывать и репостить работу с указанием автора. Права на проект остаются у автора.
- Призы:
  - **Top 3** — год бесплатного API: 1-е место Professional, 2-е Growth, 3-е Startup. Год отсчитывается с закрытия хакатона.
  - **Top 10** — плюшевая игрушка CMC.
  - **Top 30** — клавиатура CMC.
  - Всем участникам — Startup на время хакатона.
  - Заметные проекты ретвитит официальный аккаунт CMC (7,1M подписчиков).
- **Мерч не отправляют в ряд стран, включая Россию и Беларусь** (полный список на странице хакатона). При этом **API-часть приза сохраняется**. Победителей проверяют по санкционным спискам.
- API feedback организаторы ценят «больше любого отдельного сабмита». Подробная честная заметка о проблемах API — это плюс.

---

## 6. Startup tier: лимиты и доступ

| Параметр | Startup |
|---|---|
| Кредиты | 450 000 в месяц |
| Rate limit | 600 запросов в минуту |
| API-ключей | 10 |
| Частота обновления | Real-time (на Basic и Builder — 15 с) |
| `convert` за вызов | до 40 валют |
| WebSocket | 10 соединений × 100 подписок, 0,025 кредита за полученное сообщение |
| История daily | с 2010 (котировки, OHLCV), с 2013 (листинги, global metrics), с 2018 (биржи), с 2020 (RWA) |
| История intraday (5m–12h) | 1 месяц |

### Недоступно на Startup (вернёт 403 с `error_code` 1006 `API_KEY_PLAN_NOT_AUTHORIZED`)

| Эндпоинт | С какого плана |
|---|---|
| `/v2/cryptocurrency/market-pairs/latest` — market pairs монеты | Growth |
| `/v1/exchange/listings/latest` — рейтинг бирж | Growth |
| `/v1/exchange/quotes/latest` | Growth |
| `/v1/exchange/market-pairs/latest` | Growth |
| `/v5/real-world-assets/market-pairs/list` — **хотя он указан в описании RWA-трека** | Growth |
| `/v1/community/trending/token`, `/v1/community/trending/topic` | Growth |
| `/v1/content/latest`, `/v1/content/posts/*` (новости, посты) | Growth |
| `/v5/cmc-ai/*` (сгенерированные CMC AI ответы с источниками) | Enterprise |
| `/v1/chat/completions` (OpenAI-совместимый чат с инструментами CMC) | По заявке, только избранные enterprise-клиенты |
| RWA quotes historical с интервалами 5m–45m | Enterprise |

Матрица собрана из HTML страницы тарифов, полная версия — в [`reference/plan-matrix.txt`](reference/plan-matrix.txt). На Round 1 организаторы обещали «broader endpoint access» для участников, поэтому **доступ стоит проверить на своём ключе первым же делом**. Если что-то из списка выше откроется, это можно использовать. Если нет — на этом построен один из пунктов API feedback (документация треков рекомендует эндпоинты, недоступные на выданном плане).

---

## 7. Каталог эндпоинтов (Startup: ✅ есть, ❌ нет)

Base URL: `https://pro-api.coinmarketcap.com`. Заголовок: `X-CMC_PRO_API_KEY: <key>`. «K» — keyless: работает без ключа через префикс `/public-api`.

### Cryptocurrency
| Эндпоинт | Startup | Кредиты | K |
|---|---|---|---|
| `GET /v1/cryptocurrency/map` | ✅ | 1 за вызов | K |
| `GET /v2/cryptocurrency/info` | ✅ | 1 за 250 монет | K |
| `GET /v3/cryptocurrency/listings/latest` (обновление 15 с) | ✅ | 1 за 250 + 1 за каждый доп. `convert` | K |
| `GET /v3/cryptocurrency/quotes/latest` (15–25 с) | ✅ | 1 за 250 + convert | x402 |
| `GET /v3/cryptocurrency/quotes/historical` | ✅ | 1 за 100 точек + convert | |
| `GET /v1/cryptocurrency/listings/historical` (снапшот на дату, с 2013-04-28) | ✅ | 1 за 100 монет | |
| `GET /v1/cryptocurrency/listings/new` | ✅ | 1 за 250 | |
| `GET /v2/cryptocurrency/ohlcv/latest` | ✅ | — | |
| `GET /v5/cryptocurrency/ohlcv/historical` (**новый с 12 ноября 2026**: 15m, 1h, 4h, 1d, 1w, 1M; компактные строки по 10 значений; v1 и v2 объявлены deprecated) | ✅ | 1 за 100 свечей, пустой ответ бесплатен | |
| `GET /v1/cryptocurrency/trending/latest`, `/most-visited`, `/gainers-losers` | ✅ | 1 за 250 | |
| `GET /v2/cryptocurrency/price-performance-stats/latest` | ✅ | 1 за 250 | |
| `GET /v1/cryptocurrency/categories`, `/category` | ✅ | categories: 1 + 1 за 200; category: 1 за 250 | K |
| `GET /v1/cryptocurrency/airdrops`, `/airdrop` | ✅ | 1 за вызов | |
| `GET /v2/simple/price` (лёгкая цена по id, slug или symbol) | ✅ | 1 за 250 | K |
| `GET /v2/cryptocurrency/market-pairs/latest` | ❌ | | |

### Global metrics и индексы
| Эндпоинт | Startup | Кредиты | K |
|---|---|---|---|
| `GET /v1/global-metrics/quotes/latest` | ✅ | 1 + convert | K |
| `GET /v1/global-metrics/quotes/historical` (с 2013) | ✅ | 1 за 100 точек | |
| `GET /v3/fear-and-greed/latest`, `/historical` | ✅ | 1 | K |
| `GET /v1/altcoin-season-index/latest`, `/historical` | ✅ | 1 | K |
| `GET /v3/index/cmc100-latest`, `/cmc100-historical`, `/cmc20-latest`, `/cmc20-historical` | ✅ | 1 | K |
| `GET /v1/blockchain/statistics/latest` (BTC, LTC, ETH) | — | 1 | |

### Derivatives (доступны на **всех** планах, включая Basic)
| Эндпоинт | Что возвращает | Кредиты |
|---|---|---|
| `GET /v5/exchange/derivatives/list` | Деривативные биржи: OI, объём, комиссии maker/taker, скоринг | 1 за 250 |
| `GET /v5/exchange/derivatives/market-pairs/list/latest` | Пары одной биржи: OI, index price, basis, funding | 1 за 250 |
| `GET /v5/cryptocurrency/derivatives/market-pairs/list/latest` | Пары одной монеты по всем биржам: OI, basis, funding | 1 за 250 |
| `GET /v5/derivatives/liquidations/quotes/latest` | Сумма ликвидаций long, short и total | 1 |
| `GET /v5/derivatives/liquidations/exchange/list/latest` | Ликвидации по биржам | 1 за 250 |
| `GET /v5/derivatives/liquidations/cryptocurrency/list/latest` | Ликвидации по монетам в окнах 1h, 4h и 24h (обновление 60 с) | 1 за 250 |

### Exchange
| Эндпоинт | Startup | Кредиты | K |
|---|---|---|---|
| `GET /v1/exchange/map` | ✅ | 1 | K |
| `GET /v1/exchange/info` | ✅ | 1 за 250 | |
| `GET /v1/exchange/assets` (proof of reserves, холдинги) | ✅ | — | |
| `GET /v1/exchange/quotes/historical` (с 2018-04-26) | ✅ | 1 за 100 точек | |
| `/v1/exchange/listings/latest`, `/quotes/latest`, `/market-pairs/latest` | ❌ | | |

### Real World Assets (`/v5/real-world-assets/*`, 7,8K+ активов, 6 типов)
| Эндпоинт | Startup | Кредиты | Обновление |
|---|---|---|---|
| `GET /map` (→ `rwa_id`) | ✅ | **0** | 30 с |
| `GET /info` | ✅ | 1 за 250 | 30 с |
| `GET /assets/list` (пагинация, сортировка по `rwa_rank`) | ✅ | 1 за 250 + convert | 1 мин |
| `GET /quotes/latest` (агрегат + список токенов + `tradfi_markets`) | ✅ | 1 за 250 + convert | 60 с |
| `GET /quotes/historical` (**новый с 18 ноября 2026**, т.е. с открытия хакатона; daily с 2020, hourly за 1 месяц) | ✅ | 1 за 100 точек | |
| `GET /issuers/list` | ✅ | 1 | 30 с |
| `GET /issuers` (`issuer_id` → все его токены) | ✅ | 1 | 30 с |
| `GET /market-pairs/list` | ❌ | | |

Особенности RWA:
- `asset_type` принимает `stock`, `commodity`, `currency`, `government_security`, `etf`, `real_estate`.
- В запросе можно использовать только один тип идентификатора: `rwa_id`, `rwa_slug` или `symbol`.
- `limit` по умолчанию 100, максимум 250.
- Quotes latest возвращает `average_tokenized_price`, `tokenized_market_cap`, `tokenized_volume_24h`, массив `tokens[]` (у каждого есть `crypto_id`) и `tradfi_markets[]`.
- По `crypto_id` можно перейти к `/v3/cryptocurrency/quotes/latest` и к истории обычных криптоэндпоинтов.
- Для акций в `info` есть поля `employees`, `founded`, `industry`, `primary_exchange`, `cik`.
- Известная ловушка (нашёл участник Round 1): **в RWA нет поля единиц измерения.** Золото у одного эмитента может стоить за грамм, у другого за тройскую унцию — получается фиктивное «расхождение 97%».

### DEX (on-chain)
Кредиты на страницах DEX-эндпоинтов не указаны — смотреть `status.credit_count` в ответе.
- ✅ на всех планах, многие доступны keyless (K):
  - `GET /v1/dex/search`, `/v1/dex/token`, `/v1/dex/token/price`, `/v1/dex/token/pools`
  - `GET /v1/dex/token-liquidity/query`, `/v1/dex/liquidity-change/list`
  - `GET /v1/dex/security/detail`
  - `GET /v1/dex/tokens/transactions` — свопы со стороной сделки `tp`, суммой в USD `v` и адресом мейкера `ma`
  - `GET /v4/dex/pairs/quotes/latest`, `/v4/dex/spot-pairs/latest`
  - `GET /v1/k-line/candles`, `/v1/k-line/points`
  - `GET /v1/dex/platform/list`, `/detail`
  - Холдеры: `GET /v1/dex/holders/count`, `POST /v1/dex/holders/list`, `POST /v1/dex/holders/detail`
- ✅ начиная со Startup: `POST /v1/dex/tokens/trending/list`, `/v1/dex/new/list`, `/v1/dex/meme/list`, `/v1/dex/gainer-loser/list`.
- ✅ начиная с Builder: `POST /v1/dex/token/price/batch`, `/v1/dex/tokens/batch-query`, `GET /v1/dex/holders/tag_count`, `/v1/dex/holders/trend/list`.

### Tools
- `GET /v2/tools/price-conversion` — на Startup доступна история за 1 месяц. Keyless.
- `GET /v1/fiat/map` — 93 фиата и 4 металла (XAU, XAG, XPT, XPD).
- `GET /v1/key/info` — расход кредитов и лимиты ключа.
- `GET /v1/tools/postman` — Postman-коллекция.

---

## 8. Другие способы доступа (полезно для «Interesting use of the API»)

**Keyless Public API** — `https://pro-api.coinmarketcap.com/public-api/...`, без ключа и аккаунта.
- 36 эндпоинтов (помечены K выше; полный список в `reference/guides/pro-api-reference__keyless-public-api.md`).
- Лимит считается по IP. Ответ 429 означает «подожди», а не жёсткий запрет.
- **Подходит для публичного демо: судьи откроют его без ключа, а ключ не утечёт.**

**CMC MCP** — `https://mcp.coinmarketcap.com/mcp`, заголовок `X-CMC-MCP-API-KEY`.
```bash
claude mcp add --transport http cmc-mcp https://mcp.coinmarketcap.com/mcp --header "X-CMC-MCP-API-KEY: $CMC_KEY"
```
12 инструментов:
- `search_cryptos`
- `get_crypto_quotes_latest`
- `get_crypto_info`
- `get_crypto_metrics` (холдеры: киты и розница, время удержания)
- `get_crypto_technical_analysis` (SMA, EMA, MACD, RSI, Фибоначчи, pivots)
- `get_crypto_latest_news`
- `search_crypto_info` (семантический поиск по whitepaper и FAQ)
- `get_global_metrics_latest` (включая fear and greed, altseason, ETF flows)
- `get_global_crypto_derivatives_metrics`
- `get_crypto_marketcap_technical_analysis`
- `trending_crypto_narratives`
- `get_upcoming_macro_events`

Через MCP доступны **новости и TA, которых нет в REST на Startup**.

**x402** — оплата за вызов, 0,01 USDC на Base, без ключа, бета, 30 вызовов в минуту на кошелёк.
- Эндпоинты: `/x402/v3/cryptocurrency/quotes/latest`, `/x402/v3/cryptocurrency/listings/latest`, `/x402/v4.1/dex/pairs/quotes/latest`, `/x402/v2/dex/search`, `/x402/mcp`.
- Первый запрос возвращает 402 и base64-заголовок `payment-required`. Дальше нужно подписать платёж и повторить запрос с заголовком `PAYMENT-SIGNATURE`.

**WebSocket (бета)** — `wss://pro-stream.coinmarketcap.com/v1`, ключ передаётся в заголовке или параметре `CMC_PRO_API_KEY`.
- CEX-канал: `market@crypto_latest_price` (около 5 с для топ-500 монет, около 15 с для остальных).
- DEX-каналы: `onchain@token_agg_event`, `@transaction`, `@liquidity_event`, `@kline`, `@token_metric`, `@pool_metric`, `@unique_trader`, `@holders_metrics`, `@holder_wallet_update`.

**SDK**
- `npm i @coinmarketcap/sdk`
- `pip install coinmarketcap-sdk`
- Go SDK
- Для keyless-режима: `environment: 'public'`.

**CLI**: `brew install coinmarketcap-official/CoinMarketCap-CLI/cmc`.

**Agent Skills** — `market-report`, `crypto-research`, `coin-research` и другие (описания в `reference/guides/ai-agent-hub__skills__*.md`).

---

## 9. Конвенции API и подводные камни

- Конверт ответа: `{ data, status: { timestamp, error_code, error_message, elapsed, credit_count, notice } }`.
- **Использовать CMC ID, а не символы** (BTC = 1, ETH = 1027). Символ, который есть у нескольких монет, молча разрешается в монету с наибольшей капитализацией.
- **Ответы v3 `listings/latest` и `quotes/latest` содержат `quote` как массив объектов валют**, а не объект с ключом `USD`, как в v1 и v2. Участник Round 2 из-за этого получал пустые индикаторы при HTTP 200.
- В v1 и v2 эндпоинтов quotes и info поле `data` — объект с ключами из переданных id.
- Бывает HTTP 200 с ошибкой в `status.error_code`. Проверять оба.
- Ошибки:
  - 401: 1001 (неверный ключ), 1002 (нет ключа)
  - 403: 1006 (план не поддерживает эндпоинт)
  - 429: 1008 (минутный лимит, подождать 60 с), 1009 и 1010 (дневной и месячный лимит), 1011 (лимит по IP)
  - 500: повторить с exponential backoff
- Кредиты считаются пакетами:
  - latest-эндпоинты — 1 кредит за 250 элементов;
  - historical — 1 кредит за 100 точек;
  - каждая валюта в `convert` сверх первой — +1 кредит.
  - Пример: месяц 5-минуток — около 87 кредитов.
- Завершённые периоды истории стоит кешировать, а бэкфилл отделить от регулярных обновлений.
- Hourly OHLCV до 2020-09-22 приходит без объёма.

---

## 10. Что лежит в `reference/`

- `HACKATHON_BRIEF.md` — этот файл, в корне проекта.
- `reference/plan-matrix.txt` — матрица доступности эндпоинтов по шести планам.
- `reference/endpoints/*.md` — 89 страниц эндпоинтов: параметры, схемы ответов, примеры на cURL, TS, Python и Go. Файлы `_<категория>.md` — индексы категорий.
- `reference/guides/*.md` — гайды: quick start, rate limits, conventions, WebSocket, MCP, x402, skills, SDK, changelog, FAQ.
- `reference/llms.txt` — индекс документации. `reference/llms-full.txt` — гайды одним файлом.

Решить, коммитить ли `reference/` в публичный репозиторий. Это публичные доки CMC, но они раздувают репо. Проще добавить в `.gitignore`.

---

## 11. Разведка: что выигрывало в Round 1 и что уже подали в Round 2

Round 1 (сентябрь 2026):
- 🥇 Con\*\*\*orge (Professional), 🥈 Edy\*\*\*ong (Growth), 🥉 Eep\*\*\*eer (Startup).
- Edy\*\*\*ong — по всей видимости, edycutjong с проектом **Elephant Tracks** (github.com/edycutjong/elephant, трек Data & Vis). Это вывод по маске ника, а не подтверждённый факт.

Как выглядят сильные сабмиты (Elephant Tracks, Consensus):
- **Одна конкретная неочевидная находка с числами в заголовке.** Например, «net flow +2,1%, а 62% стороны продаж — один кошелёк» — найдено через поле `ma` в `/v1/dex/tokens/transactions`, keyless и за 0 кредитов.
- **Квитанции**: сырые ответы API закоммичены (`docs/proof/*.json`, `scripts/out/`), есть скрипт, который воспроизводит все цифры.
- **Страница для судей** (`/judge`) — путь на 90 секунд по самым сильным доказательствам.
- Офлайн-тесты (у Consensus 105 штук), демо работает без живого ключа.
- **Развёрнутый `api-feedback.md`** (у Consensus 24 пункта из реальных вызовов: дубли `market_id`, отсутствие единиц у RWA, неясно, какие эндпоинты доступны на каком плане).
- Provenance в UI: у каждого числа видны эндпоинт и время данных.

Шаблонные идеи, которых много (от них нужно отличаться):
- «Дашборд + AI-аналитик + MCP-обёртка над quotes и listings».
- «Индекс здоровья рынка + скринер» — например, Signal Atlas, уже поданный в Round 2.
- «Агент-файрвол перед свопом».

---

## 12. Выводы для выбора проекта

- Каждый трек оценивается в первую очередь по «работает ли» (30 баллов). Нужно задеплоенное демо, по возможности работающее на keyless-эндпоинтах, плюс видео на случай, если ссылка упадёт.
- «Интересное использование API» (20 баллов) — свежие поверхности, которые мало кто трогал:
  - `/v5/real-world-assets/quotes/historical` (вышел 18 ноября);
  - `/v5/cryptocurrency/ohlcv/historical` (12 ноября);
  - деривативы и ликвидации (доступны на всех планах);
  - DEX-свопы с адресом мейкера и холдеры;
  - WebSocket (с Startup).
- Не опираться на недоступное на Startup (market pairs, content, community, CMC AI). Если очень нужно — проверить доступ на своём ключе в первый же час.
- Три направления, которые закрываются эндпоинтами Startup (по одной строке):
  1. **RWA**: премия или дисконт обёрток относительно TradFi-цены и между эмитентами, с историей через новый `quotes/historical`, нормализацией единиц и концентрацией по эмитентам (`quotes/latest` с `tokens[]` и `tradfi_markets[]`, `issuers`).
  2. **Markets**: расхождение funding и basis по биржам вместе с ликвидациями 1h, 4h и 24h — сканер перекоса позиционирования с алертами (`/v5/...derivatives...`, `/v5/derivatives/liquidations/*`).
  3. **AI Agents**: агент, который совмещает CMC MCP (новости, TA, нарративы) с REST-данными, которых в MCP нет (RWA, ликвидации, DEX-холдеры), и отвечает с provenance. Это прямо отвечает на критерий «делает то, чего нельзя одним вызовом API».
- Вести `docs/api-feedback.md` с первого вызова. Организаторы ценят его выше любого отдельного сабмита.

## 13. Что не удалось собрать

- Вкладка **Q&A на DoraHacks** — SPA, закрыта AWS WAF captcha, текст получить не удалось. Открыть вручную: https://dorahacks.io/hackathon/coinmarketcap-api-202611/qa
- Полный список сабмитов Round 2 по той же причине недоступен. Найдены только отдельные проекты через поиск.
