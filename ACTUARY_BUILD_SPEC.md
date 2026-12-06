# ACTUARY — Полная продуктовая и техническая спецификация для билдинга

> **Проект:** **Actuary** — *Life Tables, Mortality Risk & Survivorship Forensics for 13 Years of Crypto*  
> **Хакатон:** Build with CMC: API Hackathon, Round 2 (дедлайн: **9 декабря 2026, 23:59 UTC**)  
> **Трек:** **Data and Visualisation**  
> **Цель:** Top 1–3 (максимальный балл по всем 5 критериям, 100% живучесть демо во время судейства 10–25 декабря после отката Startup → Basic)

---

## Содержание

1. [Концепция и стратегия победы](#1-концепция-и-стратегия-победы)
2. [Семь неочевидных находок (ядро продукта)](#2-семь-неочевидных-находок-ядро-продукта)
3. [Методология: защита от любой критики](#3-методология-защита-от-любой-критики)
4. [Архитектура работы с CoinMarketCap API и бюджет кредитов](#4-архитектура-работы-с-coinmarketcap-api-и-бюджет-кредитов)
5. [Day-0 Preflight: обязательные проверки в первые 30 минут](#5-day-0-preflight-обязательные-проверки-в-первые-30-минут)
6. [Математический и статистический движок](#6-математический-и-статистический-движок)
7. [Системная архитектура и технологический стек](#7-системная-архитектура-и-технологический-стек)
8. [Структура репозитория](#8-структура-репозитория)
9. [ETL-пайплайн, хранилище и схемы данных](#9-etl-пайплайн-хранилище-и-схемы-данных)
10. [Спецификация фронтенда, UX и визуализаций](#10-спецификация-фронтенда-ux-и-визуализаций)
11. [Живой Keyless-слой и динамические OG-сертификаты](#11-живой-keyless-слой-и-динамические-og-сертификаты)
12. [Доказательства (Receipts), Provenance, тестирование и воспроизводимость](#12-доказательства-receipts-provenance-тестирование-и-воспроизводимость)
13. [Маршрут `/judge` (90-секундный тур для жюри)](#13-маршрут-judge-90-секундный-тур-для-жюри)
14. [Заготовка для `docs/api-feedback.md`](#14-заготовка-для-docsapi-feedbackmd)
15. [План реализации по фазам и чеклист сабмита](#15-план-реализации-по-фазам-и-чеклист-сабмита)

---

## 1. Концепция и стратегия победы

### Питч в одном предложении
**Actuary** прогоняет **13+ лет исторических снапшотов рейтинга CoinMarketCap** (с 28 апреля 2013 года) и полный реестр деактивированных монет через математику страховых актуариев (таблицы смертности Каплана–Майера, тест Линди на распределении Вейбулла, регрессия Кокса) и рейтинговых агентств S&P (матрицы миграции рангов), чтобы впервые честно ответить: **сколько живёт криптовалюта, работает ли в крипте эффект Линди, как быстро умирают «дети пузыря» и каковы шансы выжить у конкретной монеты или портфеля**.

### Почему это попадание в Top 1–3 именно в треке *Data and Visualisation*

| Критерий оценки (100 баллов) | Вес | Как Actuary закрывает критерий на максимум |
|---|---|---|
| **Does it work?** | **30** | Статические предрасчитанные артефакты (мгновенная загрузка <100 мс) + живой слой **100% на Keyless Public API** через тонкий edge-прокси. Во время судейства (10–25 декабря, когда Startup-ключ уже откатился на Basic) сайт работает безупречно без ключа и без 403-ошибок. |
| **Shows something genuinely non-obvious** | **25** | Ни сайт `coinmarketcap.com`, ни один одиночный вызов API не могут посчитать: медианную жизнь топ-100 с цензурированием, параметр Вейбулла $k$ (тест Линди), риск винтажа по Коксу, матрицу миграции рангов, опережающий сигнал падения `num_market_pairs` и премию ошибки выжившего. |
| **Interesting use of the API** | **20** | Масштабная склейка ~710+ еженедельных снапшотов `/v1/cryptocurrency/listings/historical` (с 2013 года) с `/v1/cryptocurrency/map?listing_status=inactive,untracked`, полем `notice` из `/v2/cryptocurrency/info`, макрорежимом из `/v1/global-metrics/quotes/historical`, просадками из `/v2/cryptocurrency/price-performance-stats/latest` и живым Keyless-слоем `v3` + `global-metrics/latest`. |
| **Craft and clarity of the output** | **15** | Журнальная визуальная эстетика уровня *The Economist / FT / Tufte* (а не шаблонный фиолетовый крипто-дашборд), честные доверительные интервалы (Гринвуд, Вильсон, бутстрап), три переключаемых определения смерти, очистка миграций и **Provenance Pill** у каждой цифры. |
| **Presentation** | **10** | Выделенный маршрут `/judge` на 90 секунд, генератор шаримых **Актуарных свидетельств** (OG-карточки для X), видео-демо, `make verify` + закоммиченные `docs/proof/*.json` + глубокий `docs/api-feedback.md`. Подача подчёркивает уникальное преимущество CMC — глубину архива с 2013 года и сохранение мёртвых монет (высокий шанс ретвита от `@CoinMarketCap`). |

---

## 2. Семь неочевидных находок (ядро продукта)

Весь продукт строится вокруг 7 взаимосвязанных исследовательских модулей, дающих конкретные проверяемые цифры:

1. **Таблицы смертности и медианная жизнь (Kaplan–Meier + RMST):**
   - Медианная продолжительность жизни монеты, попавшей в Топ-100 / Топ-500 / всю вселенную CMC.
   - Условная ожидаемая продолжительность жизни $e(a)$ для монеты в возрасте $a \in \{0, 1, 3, 5\}$ лет.
   - Для элитных когорт (например, Топ-10), где медиана ещё не достигнута — **RMST** (Restricted Mean Survival Time) на горизонте 10 лет.
2. **Тест Линди (распределение Вейбулла + сглаженная кривая риска $h(t)$):**
   - **Главная цифра в заголовок и твит:** параметр формы Вейбулла $k$ (с 95% bootstrap ДИ и p-value теста правдоподобия против $H_0: k = 1$).
   - Если $k < 1$ — риск смерти снижается с возрастом («крипта подчиняется эффекту Линди»). Если $k \approx 1$ — возраст не защищает (экспоненциальный распад без памяти). Если $k > 1$ — старение/устаревание.
   - Проверяем устойчивость вердикта сразу на всех 3 определениях смерти.
3. **Эффект винтажа и «дети пузыря» (модель Кокса + Log-Rank тест):**
   - Сравниваем когорты по году входа и по макрорежиму рынка на момент рождения: **Эйфория** ($c \ge 0.90$), **Транзит** ($0.50 < c < 0.90$), **Криптозима** ($c \le 0.50$), где $c(t) = \text{Mcap}(t) / \max_{\tau \in [t-365\text{д}, t]} \text{Mcap}(\tau)$.
   - Многофакторная модель пропорциональных рисков Кокса: `log(entry_rank)`, `coin vs token`, родительская сеть (`Ethereum`, `BNB`, `Solana`, `Native`, `Other`), `infinite_supply`, `mineable`, режим рождения $c$, `log(1 + num_market_pairs)`, `log(vol/mcap)`. Все выводы строго формулируются как статистические ассоциации (Hazard Ratios), без голословной причинности.
4. **Матрица миграции рангов в стиле S&P ($P_{ij}$) и тест марковской памяти:**
   - Годовая матрица вероятностей перехода между 7 состояниями: `Top 1–10`, `11–50`, `51–100`, `101–250`, `251–1000`, `>1000` и поглощающее состояние `Dead`.
   - **Вероятность камбэка:** шанс вернуться в Топ-100 после устойчивого выпадения.
   - **Тест памяти рынка:** сравниваем эмпирическую 3-летнюю матрицу переходов $P_{\text{emp}}^{(3)}$ со степенью годовой матрицы $(P^{(1)})^3$. Расхождение показывает, обладает ли движение по рейтингу инерцией/памятью.
5. **Опережающий сигнал смерти (Event Study по `num_market_pairs`):**
   - Выравниваем все умершие монеты по точке смерти $T = 0$ и смотрим на медианную траекторию `num_market_pairs` и `volume_24h / market_cap` на окне $[T - 52\text{ нед}, T]$.
   - Показываем, за сколько месяцев до официального делистинга обрушивается число рыночных пар, и выводим живой список **«Зомби / Pre-Delisting Watchlist»** среди ныне активных монет (с учётом ATH drawdown из `price-performance-stats/latest`).
6. **Премия за ошибку выжившего (Honest vs Look-Ahead Backtest):**
   - Сравнение двух стратегий на горизонте 2014–2026:
     - *Честная (Point-in-Time):* 1 января каждого года покупаем равновзвешенный (и cap-weighted) Топ-20 из реального снапшота `listings/historical` (учитывая умершие монеты).
     - *Наивная (Survivorship-Biased):* берём сегодняшний Топ-20 и проецируем его назад в историю.
   - Наглядная количественная оценка «иллюзии доходности» в процентных пунктах CAGR.
7. **Интерактивное «Актуарное свидетельство» на любую монету и портфель + 3 «Мёртвых двойника» (k-NN):**
   - Для любой активной монеты CMC: текущая условная вероятность выжить 1 / 3 / 5 лет с поправкой Кокса.
   - **3 «Мёртвых двойника»:** ближайшие исторические умершие монеты, найденные методом k-NN **в том же самом возрасте $a$** по профилю (`log rank`, `log mcap`, `log vol/mcap`, `log(1 + pairs)`, `coin/token`, `birth_regime`).
   - **Портфельный калькулятор:** пользователь вводит 2–10 монет с весами → получает ожидаемое число выживших активов через 3 и 5 лет, вероятность потери ≥1 позиции, «самое слабое звено» и иллюстративную актуарную ставку риска.
   - Автогенерация шаримой **OG-карточки (1200×630 PNG)** для X/Twitter.

---

## 3. Методология: защита от любой критики

Любой статистический проект по крипте уязвим к трём упрёкам: «вы подогнали определение смерти», «вы посчитали ребрендинги смертями» и «стейблкоины/обёртки искажают выборку». В Actuary все три упрёка закрыты на уровне архитектуры и интерактивных переключателей в UI.

### 3.1. Три переключаемых определения смерти
Все графики, таблицы смертности и тест Линди предрассчитываются для каждого из трёх определений и мгновенно переключаются в верхней панели:

| Режим | ID | Точное формальное правило | Дата события $T_{\text{death}}$ | Кого ловит |
|---|---|---|---|---|
| **Жёсткая (Delisted)** | `hard` | Монета находится в `map?listing_status=inactive` (`is_active == 0`) **или** полностью исчезла из снапшотов с `num_market_pairs == 0` до даты заморозки. | `last_historical_data` из `map` (либо дата последнего снапшота, если поле пусто). | Полные делистинги, закрытые сети, скамы, обанкротившиеся проекты. |
| **Ранговая (League Exit)** | `rank` | Монета вошла в целевую лигу (например, Топ-100 или Топ-500, с фильтром персистентности ≥2 недели подряд), затем выпала из неё и **не возвращалась 52 недели подряд** (или умерла по `hard`). | Первая неделя устойчивого выпадения из лиги. | «Потерявшие релевантность» проекты, скатившиеся на дно рейтинга. |
| **Экономическая (Zombie −95%)** | `economic` | Цена упала на **≥95%** от максимальной зафиксированной цены в снапшотах (или от ATH) и в течение последующих **52 недель** ни разу не восстановилась хотя бы в **2×** от минимума (или умерла по `hard`). | Дата первого пробития порога −95%, подтверждённого отсутствием восстановления за 52 нед. | «Живых зомби», которые формально числятся `active` с объёмом $500 на 1 паре. |

### 3.2. Правое цензурирование и фильтр шума ранга
- **Правое цензурирование (`event = 0`):** все монеты, живые на дату заморозки датасета $T_{\text{freeze}}$ (например, `2026-12-06`), **не удаляются** из выборки, а участвуют в расчётах как правоцензурированные наблюдения на момент $t_i = T_{\text{freeze}} - T_{\text{entry}, i}$.
- Для определений `rank` и `economic` горизонт наблюдения урезается корректно: если монета выпала из Топ-100 меньше 52 недель назад (после декабря 2025), она считается **цензурированной** (ещё может вернуться), а не умершей — это исключает искусственный всплеск смертности на хвосте 2026 года!
- **Персистентность входа:** для когорт Топ-100 / Топ-500 монета засчитывается как вошедшая, если удерживалась в лиге ≥2 последовательных еженедельных снапшота (опционально сравнивается с 4 неделями в методологии).

### 3.3. Фильтр «Реинкарнаций» (очистка миграций и ребрендингов)
Ложные смерти возникают, когда проект меняет тикер и получает новый CMC ID (`MATIC → POL`, `LEND → AAVE`, `VEN → VET`, `RNDR → RENDER`, `FTM → S`, `MKR → SKY`, `EOS → A`, `OCEAN/AGIX → FET/ASI`). При этом **коллапсы с форком (`LUNA → LUNC/LUNA2`, `FTT`) — это настоящие смерти**, а не миграции!

Трёхступенчатая очистка:
1. **Авторазбор поля `notice` из `/v2/cryptocurrency/info`:**
   - Regex-классификатор на два класса:
     - `migration_candidate`: `migrated to`, `token swap`, `rebranded to`, `renamed to`, `contract swap`, `upgraded to`, `merged into`.
     - `collapse_or_exploit`: `exploit`, `hack`, `bankrupt`, `insolvency`, `delisted`, `scam`, `rug`, `discontinued`, `shut down`.
2. **Эвристический матчер кандидатов:**
   - Пара `(inactive A, active B)`, если совпадает домен `urls.website` или `twitter_username` или `urls.source_code`, либо `|B.date_added - A.last_historical_data| <= 45 дней` при высокой схожести `name`/`slug`.
3. **Курируемый вручную файл `pipeline/curated/migrations.json`:**
   - Ручная верификация всех кандидатов из исторического Топ-300 с явным полем `classification` (`benign_migration` vs `collapse_relaunch`) и ссылкой на причину.
   - В модели: при включённом переключателе **«Exclude Verified Migrations (ON)»** (по умолчанию) старый и новый ID либо склеиваются в одну непрерывную траекторию жизни (если это 1-в-1 миграция), либо старый ID цензурируется на дате миграции (`event = 0`), а не засчитывается как смерть. Переключатель в UI позволяет мгновенно проверить чувствительность выводов.

### 3.4. Фильтрация стейблкоинов и обёрнутых активов
- По умолчанию активен режим **Core Crypto (Excl. Stablecoins & Wrapped)**, который исключает фиатные стейблкоины и обёртки (`WBTC`, `WETH`, `STETH`, `USDT`, `USDC`, `DAI`, `BUSD` — теги `stablecoin`, `wrapped-tokens`, `liquid-staking-derivatives` из `v2/info` + ручной список).
- **Важно:** алгоритмические стейблкоины, потерпевшие крах (например, `UST`), доступны в режиме **All Assets**, чтобы пользователь мог сравнивать полную вселенную и «чистую» крипту без обёрток.

---

## 4. Архитектура работы с CoinMarketCap API и бюджет кредитов

Все пути, параметры и схемы ниже **сверенные с локальной документацией `reference/endpoints/*.md` и `reference/plan-matrix.txt`**.

### 4.1. Принцип двух контуров (защита от отката Startup → Basic 9 декабря)
- **Контур A — Исторический бэкфилл (выполняется 1 раз до 9 декабря на Startup-ключе):** выгружает 13 лет истории (~16K–22K кредитов из 450K лимита), сохраняет сырые gzip-снапшоты, генерирует криптографические квитанции (`docs/proof/*.json` + `manifest.sha256`) и компилирует детерминированные JSON-бандлы в `web/public/data/`.
- **Контур B — Живой рантайм веб-приложения (100% Keyless Public API, 0 кредитов, без ключа):** работает через собственный серверный кэш-прокси `/api/cmc/*` → `https://pro-api.coinmarketcap.com/public-api/...`. Судьи 10–25 декабря видят **полностью живые данные** (актуальный счётчик рождений/смертей, живые котировки и поиск любой монеты для Актуарного свидетельства, проверка новых смертей с момента заморозки) при нулевом риске `403 (1006)` и нулевом риске утечки ключа.

### 4.2. Полный реестр используемых эндпоинтов CMC API

| # | Эндпоинт | Контур / План | Ключевые параметры запроса | Используемые поля ответа (верифицированы) | Стоимость кредитов | Оценка на бэкфилл |
|---|---|---|---|---|---|---|
| 1 | `GET /v1/key/info` | Startup CLI (аудит) | — | `data.plan.{credit_limit_monthly, rate_limit_minute}`, `data.usage.current_month.credits_used` | 0–1 | ~5 |
| 2 | `GET /v1/cryptocurrency/listings/historical` | **Startup Backfill** (с `2013-04-28`) | `date=YYYY-MM-DD`, `start`, `limit=1000`, `sort=cmc_rank`, `aux=platform,tags,date_added,circulating_supply,total_supply,max_supply,cmc_rank,num_market_pairs` | `data[]`: `id`, `name`, `symbol`, `slug`, `cmc_rank`, `num_market_pairs`, `circulating_supply`, `total_supply`, `max_supply`, `infinite_supply`, `date_added`, `last_updated`, `tags`, `platform`, `quote.USD.{price, volume_24h, market_cap, percent_change_7d}` | 1 кредит / 100 монет | **~7 110** (711 недель × Top-1000) + **~6 500** (164 мес. × расширенная вселенная до 5000) ≈ **~13 610** |
| 3 | `GET /v1/cryptocurrency/map` | Startup Backfill **+ Live Keyless** | `listing_status=active` / `inactive` / `untracked`, `start`, `limit=5000`, `sort=id`, `aux=platform,first_historical_data,last_historical_data,is_active,status` | `data[]`: `id`, `rank`, `name`, `symbol`, `slug`, `is_active`, `status`, `first_historical_data`, `last_historical_data`, `platform.{id, name, symbol, slug, token_address}` | 1 кредит / вызов (**Keyless = 0**) | **~15** |
| 4 | `GET /v2/cryptocurrency/info` | Startup Backfill **+ Live Keyless** | `id=<до 250 id>`, `skip_invalid=true`, `aux=urls,logo,description,tags,platform,date_added,notice,status` | `data["<id>"]`: `id`, `name`, `symbol`, `slug`, `category` (`coin`/`token`), `logo`, `date_added`, `date_launched`, `notice`, `tags`, `tag-names`, `tag-groups`, `infinite_supply`, `platform`, `urls.{website, technical_doc, source_code, twitter}`, `twitter_username` | 1 кредит / 250 монет (**Keyless = 0**) | **~120** (на ~25K–30K уникальных ID) |
| 5 | `GET /v1/global-metrics/quotes/historical` | **Startup Backfill** (daily с 2013) | `time_start`, `time_end`, `interval=daily`, `aux=btc_dominance,eth_dominance,active_cryptocurrencies,active_exchanges,active_market_pairs,total_volume_24h,altcoin_market_cap` | `data.quotes[]`: `timestamp`, `btc_dominance`, `eth_dominance`, `active_cryptocurrencies` *(null до 2019-05-10)*, `active_market_pairs` *(null до 2019-05-10)*, `quote.USD.{total_market_cap, total_volume_24h, altcoin_market_cap}` | 1 кредит / 100 точек (~4 970 дней) | **~50** |
| 6 | `GET /v2/cryptocurrency/price-performance-stats/latest` | **Startup Backfill** (активный Топ-2500 + выжившие из когорт) | `id=<до 250 id>`, `time_period=all_time`, `skip_invalid=true` | `data["<id>"].periods.all_time`: `open_timestamp`, `high_timestamp`, `low_timestamp`, `quote.USD.{open, high, low, close, percent_change}` | 1 кредит / 250 монет | **~20** |
| 7 | `GET /v1/cryptocurrency/listings/new` | **Startup Backfill** (свежая когорта новорождённых) | `start=1`, `limit=250` | `data[]`: `id`, `name`, `symbol`, `cmc_rank`, `num_market_pairs`, `date_added`, `platform`, `quote.USD.{price, market_cap, volume_24h, cex_volume_24h, dex_volume_24h}` | 1 кредит / 250 монет | **~2** |
| 8 | `GET /v3/fear-and-greed/historical` | **Keyless** (Backfill + Live) | `start`, `limit=500` | `data[]`: `timestamp`, `value`, `value_classification` | 1 кредит / вызов (**Keyless = 0**) | **~3** |
| 9 | `GET /v3/cryptocurrency/quotes/historical` *(опц.)* | **Startup Backfill** (дозаполнение цен для бэктеста Топ-20) | `id=<batch>`, `time_start`, `time_end`, `interval=weekly`, `skip_invalid=true` | `data["<id>"].quotes[]`: `timestamp`, `quote.USD.{price, volume_24h, market_cap}` | 1 кредит / 100 точек | **~400** *(если нужно)* |
| 10 | `GET /public-api/v3/cryptocurrency/listings/latest` | **Live Keyless** | `start=1`, `limit=250`, `aux=num_market_pairs,cmc_rank,date_added,tags,platform,max_supply,circulating_supply,total_supply` | `data[]` (массив), внутри **`quote[]` — МАССИВ** (`{id, symbol, price, volume_24h, cex_volume_24h, dex_volume_24h, market_cap, percent_change_24h, percent_change_7d}`) | **0 (Keyless)** | **0** |
| 11 | `GET /public-api/v3/cryptocurrency/quotes/latest` | **Live Keyless** | `id=<selected_id>`, `skip_invalid=true` | `data[]` (массив объектов `CryptoQuoteV3DTO`), `quote[]` (массив) | **0 (Keyless)** | **0** |
| 12 | `GET /public-api/v1/global-metrics/quotes/latest` | **Live Keyless** | — | `data`: `active_cryptocurrencies`, `total_cryptocurrencies`, `active_market_pairs`, `today_incremental_crypto_number`, `past_24h_incremental_crypto_number`, `past_7d_incremental_crypto_number`, `past_30d_incremental_crypto_number`, `tracked_yearly_number`, `quote.USD.{total_market_cap, total_volume_24h}` | **0 (Keyless)** | **0** |

**Итоговый бюджет бэкфилла:** **~14 200 – 18 000 кредитов** (~3.5–4% от месячного лимита Startup 450 000 кредитов). При лимите 600 req/min (ограничиваем клиент до 180 req/min для запаса надёжности) полная выгрузка занимает **~7–10 минут**.

### 4.3. Критические нюансы парсинга CMC API (учесть с первой строки кода)
1. **Форма `quote` различается между v1 и v3:**
   - В `v1/cryptocurrency/listings/historical`, `v1/listings/new` и `v3/quotes/historical`: `quote` — **словарь** `{"USD": {"price": ...}}`.
   - В `v3/cryptocurrency/listings/latest` и `v3/cryptocurrency/quotes/latest`: `quote` — **массив** `[{"id": 2781, "symbol": "USD", "price": ...}]`, а `data` — массив (не словарь!).
   - Обязателен единый адаптер `extract_usd_quote(item)` в Python и TypeScript.
2. **Всегда передавать `id`, никогда `symbol`:** символы не уникальны (`HOT`, `LUNA`, `BTT` и сотни дублей), а в `v2/info` поиск по `symbol` меняет форму ответа на массив.
3. **Проверка HTTP 200 + `status.error_code`:** CMC может вернуть HTTP 200 с ненулевым `status.error_code` (причём `error_code` бывает и `int 0`, и `str "0"`). Клиент обязан проверять `str(status.get("error_code", "0")) == "0"`.
4. **Нули до мая 2019 в `global-metrics/quotes/historical`:** поля `active_cryptocurrencies`, `active_market_pairs`, `total_volume_24h_reported` равны `null` до `2019-05-10`, а `active_exchanges` — до `2019-06-18`. Наш индекс режима $c(t)$ опирается на `quote.USD.total_market_cap`, который доступен с 2013 года без пробелов.
5. **`tags` в `listings/historical`:** согласно доке, исторически возвращается только тег `"mineable"`. Категории/сектора (`defi`, `meme`, `stablecoin`, `layer-1`) джойнятся из `v2/cryptocurrency/info` (и в Cox-модели явно помечаются как текущая классификация, чтобы не вносить look-ahead bias в базовую модель).
6. **Неактивные монеты в `quotes/latest`:** согласно `changelog.md (v1.17.0)`, `quotes/latest` продолжает возвращать последнюю цену для монет, перешедших в `inactive` (`num_market_pairs == 0` и устаревший `last_updated`) — это дополнительный источник проверки при аутопсии.

---

## 5. Day-0 Preflight: обязательные проверки в первые 30 минут

Перед запуском полного бэкфилла запускаем скрипт `pipeline/00_preflight_probe.py` (~15 кредитов). Он проверяет 5 гипотез на живом API и сразу записывает первые наблюдения в `docs/api-feedback.md`:

1. **Проба A (КРИТИЧНАЯ — наличие мёртвых ID в исторических снапшотах):**
   - Вызвать `GET /v1/cryptocurrency/listings/historical?date=2018-01-07&limit=500` и `GET /v1/cryptocurrency/map?listing_status=inactive&limit=5000&aux=first_historical_data,last_historical_data,is_active,status`.
   - Посчитать пересечение множеств `id` (`expected: >100` умерших монет из пика января 2018, включая BitConnect и др.).
   - **План Б (если пересечение вдруг пустое):** это мгновенно становится сенсационным главным открытием проекта (*«В исторических снапшотах рейтингов CMC вшита ошибка выжившего»*), а базовый расчёт таблиц смертности всей вселенной (40K+ монет) полностью переезжает на `GET /v1/cryptocurrency/map` (`active` + `inactive` + `untracked` по `first_historical_data` и `last_historical_data`) + `v2/info` + `v3/quotes/historical`!
2. **Проба B (Метаданные и `notice` для мёртвых монет):**
   - Передать 10 `inactive` ID из пробы A в `GET /v2/cryptocurrency/info?id=...&aux=urls,logo,description,tags,platform,date_added,notice,status&skip_invalid=true`.
   - Проверить: возвращаются ли `notice`, `date_launched`, `tags`, `category`, `urls`.
3. **Проба C (Максимальный `limit` и реальный `credit_count`):**
   - Проверить `limit=5000` на `listings/historical` и `map`; зафиксировать фактический `status.credit_count` и `status.total_count`.
4. **Проба D (Keyless `inactive` и CORS):**
   - Вызвать без ключа `GET https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/map?listing_status=inactive&limit=100&aux=first_historical_data,last_historical_data,is_active,status` и `GET https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?limit=10`.
   - Зафиксировать заголовки `Access-Control-Allow-Origin` и точную форму `quote[]` в `v3`.
5. **Проба E (Проверка Startup-плана):**
   - `GET /v1/key/info` → убедиться, что `credit_limit_monthly == 450000` и `rate_limit_minute == 600`.

---

## 6. Математический и статистический движок

Вся математика реализуется детерминированно на Python (`lifelines`, `scipy.stats`, `scipy.optimize`, `numpy`, `scikit-learn`) с фиксированным `RANDOM_SEED = 42` и покрывается модульными тестами на синтетических данных.

### 6.1. Определение времени жизни $T_i$ и статуса события $\delta_i$
Для каждой монеты $i$ в выбранной когорте (например, *Top-100 Entrants*):
- $t_{\text{enter}, i}$ — дата первого подтверждённого входа в когорту (≥2 последовательные недели в лиге; для всей вселенной — `min(first_historical_data, date_added)`).
- $t_{\text{exit}, i}$ — дата смерти согласно выбранному определению $d \in \{\text{hard}, \text{rank}, \text{economic}\}$, либо $T_{\text{freeze}}$ для цензурированных.
- Длительность жизни (в годах):
  $$T_i = \frac{\max(1, (t_{\text{exit}, i} - t_{\text{enter}, i})_{\text{days}})}{365.25}, \quad \delta_i \in \{0, 1\}$$
- **Обязательно для `rank` и `economic`:** из-за 52-недельного окна подтверждения «невозврата» эффективная дата цензурирования для этих двух определений равна $T_{\text{freeze}} - 52\text{ недели}$ (если монета не умерла по `hard` раньше). Это полностью устраняет смещение конца выборки.

### 6.2. Кривые выживания Kaplan–Meier и RMST
- Оценка выживаемости:
  $$\hat{S}(t) = \prod_{t_j \le t} \left(1 - \frac{d_j}{n_j}\right)$$
  где $n_j$ — число монет под риском перед моментом $t_j$, $d_j$ — число смертей в момент $t_j$.
- Дисперсия по формуле Гринвуда и **log-log трансформированный 95% ДИ** (гарантированно лежит внутри $[0, 1]$, в отличие от наивного линейного $\hat{S} \pm 1.96 \text{SE}$):
  $$\widehat{\text{Var}}(\hat{S}(t)) = \hat{S}(t)^2 \sum_{t_j \le t} \frac{d_j}{n_j (n_j - d_j)}$$
- **Медианная жизнь:** $\hat{m} = \inf \{ t : \hat{S}(t) \le 0.5 \}$ с ДИ по Брукмайеру–Кроули.
- **RMST (Restricted Mean Survival Time)** до горизонта $\tau = 5$ и $\tau = 10$ лет (ключевая метрика, когда медиана не определена, например в Топ-10):
  $$\widehat{\text{RMST}}(\tau) = \int_0^\tau \hat{S}(t)\,dt$$
- **Условная оставшаяся жизнь** при достижении возраста $a$:
  $$\hat{S}(a + \Delta \mid T > a) = \frac{\hat{S}(a + \Delta)}{\hat{S}(a)}$$

### 6.3. Тест Линди (Weibull MLE + Likelihood Ratio Test + Bootstrap)
- Параметрическая модель Вейбулла для правоцензурированных данных:
  $$S(t; k, \lambda) = \exp\!\left(-\left(\frac{t}{\lambda}\right)^k\right), \quad h(t; k, \lambda) = \frac{k}{\lambda}\left(\frac{t}{\lambda}\right)^{k-1}$$
- Логарифмическое правдоподобие:
  $$\ell(k, \lambda) = \sum_{i=1}^N \left[ \delta_i \left(\ln k - \ln \lambda + (k-1)\ln\frac{T_i}{\lambda}\right) - \left(\frac{T_i}{\lambda}\right)^k \right]$$
- **Гипотеза Линди:** $H_0: k = 1$ (экспоненциальное распределение, риск не зависит от возраста) против $H_1: k \ne 1$.
  - Статистика отношения правдоподобий: $\Lambda = 2\big(\ell(\hat{k}, \hat{\lambda}) - \ell(1, \hat{\lambda}_0)\big) \sim \chi^2_1$.
  - **1000-итерационный бутстрап** (стратифицированный по $\delta_i$) даёт 95% ДИ для $\hat{k}$.
  - Дополнительно считаем **непараметрический тест** — сглаженную кривую риска Нельсона–Аалена $\hat{h}(t)$ (ядерное сглаживание по годам 0–10), чтобы видеть, является ли риск монотонным (чистый Линди) или имеет «горб» в годы 1–2 (как в биологической/венчурной смертности).

### 6.4. Эффект года рождения и модель пропорциональных рисков Кокса
- **Индекс рыночного режима при рождении/входе:**
  $$c(t) = \frac{\text{total\_market\_cap}(t)}{\max_{\tau \in [t-365\text{д}, t]} \text{total\_market\_cap}(\tau)} \in (0, 1]$$
  - `Euphoria`: $c \ge 0.90$
  - `Transition`: $0.50 < c < 0.90$
  - `Winter`: $c \le 0.50$
- **Log-Rank тест** (попарный и многогрупповой $\chi^2$) для кривых KM по режимам рождения (`Euphoria` vs `Winter`) и по винтажам (`2013–2016`, `2017–2018`, `2019–2020`, `2021–2022`, `2023–2025`).
- **Модель Кокса (Cox PH):**
  $$h(t \mid x_i) = h_0(t) \exp(\beta^\top x_i)$$
  Ковариаты $x_i$ (измеренные строго **на момент входа $t_{\text{enter}, i}$**, без заглядывания в будущее!):
  1. `log_entry_rank` = $\ln(\text{cmc\_rank})$
  2. `is_token` = $\mathbb{I}[\text{platform} \ne \text{null}]$
  3. `platform_group` (one-hot: `Native`, `Ethereum`, `BNB`, `Solana`, `Other`)
  4. `infinite_supply` = $\mathbb{I}[\text{infinite\_supply} = \text{true}]$
  5. `is_mineable` = $\mathbb{I}[\text{"mineable"} \in \text{tags}]$
  6. `birth_euphoria` = $\mathbb{I}[c(t_{\text{enter}}) \ge 0.90]$, `birth_winter` = $\mathbb{I}[c(t_{\text{enter}}) \le 0.50]$
  7. `log_pairs_entry` = $\ln(1 + \text{num\_market\_pairs})$
  8. `log_turnover_entry` = $\ln\!\left(\epsilon + \frac{\text{volume\_24h}}{\text{market\_cap}}\right)$ (винзоризация 1%–99%)
- **Валидация модели (вау-фактор для жюри):**
  - Проверка допущения пропорциональности рисков (Schoenfeld residuals test); при нарушении — стратифицированный Кокс.
  - **Out-of-Sample Temporal Validation:** обучаем Кокс на монетах, вошедших до `2021-12-31`, предсказываем 3-летнюю выживаемость когорты `2022–2023`, выводим **Harrell's C-index** и **Brier Score** прямо в UI и `/judge`!

### 6.5. Матрица миграции рангов (S&P Style) и тест марковской памяти
- 7 дискретных состояний $s \in \{1\text{–}10,\; 11\text{–}50,\; 51\text{–}100,\; 101\text{–}250,\; 251\text{–}1000,\; >1000,\; \text{Dead}\}$.
- По всем парам еженедельных снапшотов $(t, t + 52\text{ нед})$ строим матрицу переходов $P_{ij}^{(1)} = \frac{N_{ij}}{\sum_k N_{ik}}$ с 95% **доверительными интервалами Вильсона** для каждой ячейки.
- Для `Dead`: $P_{\text{Dead}, \text{Dead}} = 1$ (поглощающее состояние).
- **Тест марковской памяти:** вычисляем 3-летнюю эмпирическую матрицу $P_{\text{emp}}^{(3)}$ по парам $(t, t + 156\text{ нед})$ и сравниваем с $(P^{(1)})^3$ по норме Фробениуса и разнице по диагонали (остаются ли лидеры «липче», чем предсказывает марковская цепь без памяти?).
- **Comeback Rate:** доля монет, устойчиво выпавших из Топ-100, которые когда-либо вернулись в Топ-100 на ≥4 недели.

### 6.6. Опережающий сигнал смерти (Event Study по `num_market_pairs`)
- Для каждой умершей монеты (`hard` death), присутствовавшей в снапшотах минимум 26 недель до смерти:
  - Сдвигаем временную ось в $\tau = t - T_{\text{death}} \in [-52, 0]$ недель.
  - Нормируем число пар к базовому уровню за год до смерти: $R_i(\tau) = \frac{\text{pairs}_i(\tau)}{\text{pairs}_i(-52)} \times 100$.
  - Считаем медиану и межквартильный размах (P25–P75) по всем умершим монетам и сравниваем с контрольной группой выживших монет того же ранга.
  - Вычисляем **медианный lead time** — за сколько недель до `last_historical_data` `num_market_pairs` падает ниже 50% от своего годового максимума.
- **Zombie / Pre-Delisting Watchlist (для живых монет):** активные монеты из исторического Топ-500, у которых за последний год `num_market_pairs` упало ≥50%, `volume_24h < $100K` и просадка от ATH ≥90% (по `price-performance-stats/latest`).

### 6.7. Премия ошибки выжившего (Survivorship Bias Premium)
- На 1 января каждого года $Y \in \{2014, \dots, 2025\}$ формируем портфель из Топ-20 не-стейблкоинов (`listings/historical?date=Y-01-01`).
- Считаем годовую доходность каждого актива до `Y+1-01-01`:
  - Если монета жива — по цене в снапшоте `Y+1-01-01`.
  - Если монета умерла внутри года — считаем два сценария (прозрачная вилка!):
    - *Оптимистичная ликвидация:* выход по последней зафиксированной цене перед исчезновением.
    - *Полное списание:* 100% потеря (цена = 0).
- Сравниваем кумулятивную кривую капитала и CAGR с наивным «look-ahead портфелем» (текущий Топ-20 2026 года, ретроспективно прокрученный с 2014/2018 года).

### 6.8. Индивидуальный скоринг «Актуарного свидетельства» и k-NN «Мёртвые двойники»
Для любой активной монеты $q$ возраста $a$ лет с вектором текущих признаков $x_q$:
1. **Условная вероятность выжить на горизонте $\Delta \in \{1, 3, 5\}$ лет:**
   $$\hat{P}_q(\text{survive } \Delta) = \left(\frac{\hat{S}_0(a + \Delta)}{\hat{S}_0(a)}\right)^{\exp(\hat{\beta}^\top x_q)}$$
   где $\hat{S}_0(t)$ — базовая функция выживаемости модели Кокса (Breslow estimator), скорректированная на текущее состояние (ранг, возраст, ликвидность, число пар, тип, режим рождения).
2. **Поиск 3 «Мёртвых двойников» (k-NN в том же возрасте):**
   - Из истории всех умерших монет берём срезы-наблюдения, сделанные в возрасте $a_{\text{hist}} \in [0.8 a, 1.2 a]$ (минимум $\pm 0.25$ года, чтобы для молодых монет находились аналоги).
   - 6-мерный вектор признаков (стандартизованный через `RobustScaler` с фиксированными медианой и IQR):
     $$z = \big[\ln(\text{rank}),\; \ln(1 + \text{mcap}),\; \ln(\epsilon + \text{vol}/\text{mcap}),\; \ln(1 + \text{pairs}),\; \text{is\_token},\; c_{\text{birth}}\big]$$
   - Взвешенное евклидово расстояние (наибольший вес у `log_rank`, `log_pairs`, `log_turnover`); возвращаем 3 уникальных умерших монеты с наименьшим расстоянием, показывая их фотопрофиль *в том же возрасте* и сколько месяцев они прожили после этого снимка.
3. **Портфельная котировка (2–10 монет с весами $w_1, \dots, w_m$):**
   - Ожидаемая доля выжившего капитала за $\Delta$ лет: $\mathbb{E}[\text{SurvWeight}_\Delta] = \sum_k w_k \hat{P}_k(\Delta)$.
   - Ожидаемое число выживших позиций: $\sum_k \hat{P}_k(\Delta)$.
   - Вероятность потери хотя бы одной позиции (в предположении независимости — с явной оговоркой в UI, что в криптозиму корреляция смертей повышает хвостовой риск): $1 - \prod_k \hat{P}_k(\Delta)$.
   - Иллюстративная «актуарная чистая ставка смертности» за год: $\sum_k w_k (1 - \hat{P}_k(1))$.

---

## 7. Системная архитектура и технологический стек

```mermaid
flowchart LR
    subgraph "Контур A: Offline Backfill & Analytics (Python, Startup Key до 9 дек)"
        CMC_S["CMC Pro API<br/>(Startup Key)"] -->|async httpx + rate-limiter| ETL["pipeline/ingest<br/>(Resumable Fetcher)"]
        ETL -->|gzip JSON + SHA256| RAW["raw_cache/ &<br/>docs/proof/*.json"]
        RAW --> DUCK["DuckDB / Parquet<br/>(Columnar Lake)"]
        DUCK --> STATS["pipeline/analytics<br/>(lifelines, scipy, sklearn)"]
        STATS -->|Precomputed JSON ~2.5MB| ASSETS["web/public/data/*.json"]
    end

    subgraph "Контур B: Live Web App (Next.js 15, 100% Keyless во время судейства 10–25 дек)"
        ASSETS --> NEXT["Next.js 15 App Router<br/>+ D3.js Editorial Charts"]
        CMC_K["CMC Keyless Public API<br/>(/public-api/*)"] -->|cached 60s, no key| PROXY["Edge/API Route<br/>/api/cmc/*"]
        PROXY --> NEXT
        NEXT --> OG["/api/og/certificate/[id]<br/>(Satori PNG 1200x630)"]
    end

    USER["Пользователь / Судья DoraHacks"] --> NEXT
    USER --> OG
```

### Выбор стека

| Слой | Технология | Почему именно это |
|---|---|---|
| **ETL & Data Science** | Python 3.11+, `uv`, `httpx`, `tenacity`, `duckdb`, `pyarrow`, `pandas`/`polars`, `lifelines`, `scipy`, `scikit-learn`, `pydantic` | `lifelines` — золотой стандарт survival analysis (KM, Greenwood, RMST, Weibull, Cox PH, Schoenfeld, C-index) без изобретения велосипеда; DuckDB пережёвывает миллионы строк снапшотов за миллисекунды. |
| **Тестирование пайплайна** | `pytest`, `hypothesis` (опц.) | 80–100+ детерминированных офлайн-тестов: математические инварианты, парсеры v1/v3, проверка SHA-256 квитанций. |
| **Веб-приложение** | **Next.js 15** (App Router), React 19, TypeScript (strict), Tailwind CSS v4 | Мгновенный SSG/SSR, встроенный `next/og` (`ImageResponse`) для генерации PNG-сертификатов, API Routes для Keyless-прокси, деплой на Vercel за 1 минуту. |
| **Визуализации** | **D3.js** (`d3-scale`, `d3-shape`, `d3-array`, `d3-interpolate`) + кастомные React SVG-компоненты | Максимум баллов за **Craft and clarity (15 pts)** — идеальная типографика, аннотации, надгробия на Bump Chart, доверительные интервалы и микро-взаимодействия без ограничений готовых чарт-библиотек. |
| **Шрифты и UI-система** | **Editorial Archival Ledger**: `Newsreader` / `Instrument Serif` (заголовки) + `Inter` (текст) + `JetBrains Mono` (табличные цифры `tabular-nums`, Provenance pills) | Выделяется на фоне 95 одинаковых неоново-фиолетовых крипто-дашбордов. Ощущается как исследование *Financial Times / The Economist / S&P Global*. |
| **Деплой** | Vercel (бесплатный план, zero-config Next.js + Edge/Serverless `/api/cmc/*` + `/api/og/*`) | Бесплатно, быстрый глобальный CDN, стабильная ссылка для судейства 10–25 декабря. |

---

## 8. Структура репозитория

```text
actuary/
├── README.md                          # Главная витрина: главная цифра, скриншоты, список эндпоинтов, быстрый старт
├── Makefile                           # make probe | ingest | analyze | verify | dev | build
├── .env.example                       # CMC_PRO_API_KEY=your_key_here (реальный .env в .gitignore!)
├── .gitignore                         # .env, raw_cache/, reference/, .venv/, node_modules/
│
├── pipeline/                          # Python ETL + статистический движок
│   ├── pyproject.toml
│   ├── curated/
│   │   ├── migrations.json            # Курируемый реестр миграций (MATIC->POL, LEND->AAVE, и др.) + обоснования
│   │   └── exclusions.json            # Стейблкоины и wrapped-активы для режима Core Crypto
│   ├── src/actuary/
│   │   ├── config.py                  # Параметры бэкфилла, даты, пути, SEED
│   │   ├── cmc_client.py              # Async HTTPX-клиент: rate limit, retry 429/5xx, credit ledger, v1/v3 normalizer
│   │   ├── receipts.py                # Сохранение docs/proof/*.json и генерация SHA-256 manifest
│   │   ├── ingest/
│   │   │   ├── probe.py               # 00_preflight_probe: 5 проверок на <15 кредитов
│   │   │   ├── fetch_map.py           # active + inactive + untracked map
│   │   │   ├── fetch_snapshots.py     # Еженедельные Top-1000 (2013–2026) + ежемесячные расширенные
│   │   │   ├── fetch_global.py        # Global metrics historical (2013–2026) + Fear & Greed
│   │   │   ├── fetch_metadata.py      # v2/info по всем встретившимся ID (батчи по 250)
│   │   │   └── fetch_supplement.py    # price-performance-stats (all_time) + listings/new
│   │   ├── transform/
│   │   │   ├── build_warehouse.py     # Сборка DuckDB + Parquet таблиц
│   │   │   ├── detect_migrations.py   # Парсинг notice + эвристики + мердж с curated/migrations.json
│   │   │   └── build_events.py        # Генерация survival_events для 3 определений смерти (hard/rank/economic)
│   │   ├── analytics/
│   │   │   ├── kaplan_meier.py        # KM, Greenwood log-log CI, медиана, RMST(5y/10y)
│   │   │   ├── lindy_weibull.py       # Weibull MLE, LRT (k=1), 1000x bootstrap CI, Nelson-Aalen hazard
│   │   │   ├── cox_vintage.py         # Режимы рождения c(t), Log-Rank, Cox PH, Schoenfeld, temporal C-index/Brier
│   │   │   ├── migration_matrix.py    # 7x7 S&P transition matrix, Wilson CI, Markov P^3 diff, comeback rate
│   │   │   ├── pre_delisting.py       # Event study T-52w..0 по num_market_pairs + Zombie Watchlist
│   │   │   ├── survivorship_bt.py     # Point-in-time Top-20 vs Look-Ahead Top-20 (2014–2026)
│   │   │   ├── dead_twins.py          # RobustScaler + age-bucketed k-NN индекс для Актуарного свидетельства
│   │   │   └── export_web.py          # Экспорт компактных валидированных JSON в web/public/data/
│   │   └── verify.py                  # Проверка SHA-256 квитанций и инвариантов артефактов
│   └── tests/                         # 80+ офлайн-тестов (pytest)
│       ├── test_parsers.py            # v1 vs v3 quote, error_code string/int, pre-2019 nulls
│       ├── test_kaplan_meier.py       # Точные аналитические кейсы + правое цензурирование
│       ├── test_lindy_weibull.py      # Синтетика k=0.6, k=1.0, k=1.5
│       ├── test_cox_and_knn.py        # Out-of-sample C-index, поиск двойников
│       ├── test_migration_matrix.py   # Сумма строк == 1.0, absorbing Dead state
│       └── test_receipts.py           # Верификация docs/proof/manifest.sha256
│
├── web/                               # Next.js 15 фронтенд + Keyless-прокси + OG-генератор
│   ├── package.json
│   ├── public/data/                   # Предрасчитанные JSON-артефакты (~2–3.5 MB total)
│   └── src/
│       ├── app/
│       │   ├── layout.tsx             # Шрифты, навигация, Live Telemetry Ribbon, Provenance Context
│       │   ├── page.tsx               # Главный отчёт (Hero + Bump + Lindy + Cohorts + S&P + Event Study + Backtest)
│       │   ├── certificate/
│       │   │   ├── page.tsx           # Поиск монеты + Портфельный калькулятор
│       │   │   └── [id]/page.tsx      # Персональная страница свидетельства с динамическим OG-тегом
│       │   ├── graveyard/page.tsx     # Кладбище монет: поиск, фильтры, аутопсия
│       │   ├── judge/page.tsx         # 90-секундный тур для жюри
│       │   ├── methodology/page.tsx   # Полная методология, допущения, кредит-лог, API feedback
│       │   └── api/
│       │       ├── cmc/
│       │       │   ├── live-ticker/route.ts   # Keyless: global-metrics/latest
│       │       │   ├── coin/[id]/route.ts     # Keyless: v3/quotes/latest + v2/info
│       │       │   └── death-delta/route.ts   # Keyless: свежие inactive после даты заморозки
│       │       └── og/
│       │           └── certificate/[id]/route.tsx # Генерация 1200x630 PNG карточки (next/og)
│       ├── components/
│       │   ├── charts/                # D3 SVG-компоненты (BumpChart, SurvivalCurve, HazardPlot, CohortHeatmap, CoxForestPlot, TransitionMatrix, PreDelistingChart, SurvivorshipBacktestChart)
│       │   ├── certificate/           # ActuarialCertificateCard, DeadTwinsPanel, PortfolioQuoteBuilder
│       │   ├── provenance/            # ProvenancePill, ProvenanceDrawer (JSON-инспектор с sha256)
│       │   └── controls/              # GlobalMethodologyBar (3 death defs + universe + migration toggle)
│       └── lib/
│           ├── types.ts               # Строгие TypeScript-интерфейсы всех JSON-бандлов
│           ├── cmcKeyless.ts          # Типизированный клиент к /public-api/* с нормализацией v3 quote[]
│           └── scoring.ts             # Клиентский расчёт Cox-скора и k-NN для любой живой монеты в реальном времени
│
└── docs/
    ├── proof/                         # Закоммиченные сырые ответы CMC API (без ключа!)
    │   ├── manifest.json              # URL, params, timestamp, credit_count, sha256 каждого proof-файла
    │   ├── key_info.json
    │   ├── listings_historical_2018_01_07.json
    │   ├── listings_historical_2021_11_07.json
    │   ├── map_inactive_sample.json
    │   ├── info_dead_coins_sample.json
    │   ├── global_metrics_historical_sample.json
    │   ├── price_performance_sample.json
    │   ├── keyless_listings_latest_v3.json
    │   └── credit_ledger.json         # Полный журнал всех вызовов бэкфилла и суммарных кредитов
    ├── api-feedback.md                # Детальный честный фидбек команде CMC API
    └── methodology.md                 # Формальные формулы и ограничения
```

---

## 9. ETL-пайплайн, хранилище и схемы данных

### 9.1. Резюмируемый сборщик (`pipeline/src/actuary/cmc_client.py`)
Ключевые инженерные требования:
- **Идемпотентный файловый кэш:** каждый запрос кэшируется в `raw_cache/<endpoint>/<hash_or_date>.json.gz`. Повторный запуск `make ingest` пропускает уже скачанные даты → 0 лишних кредитов при перезапуске.
- **Token-bucket rate limiter:** 180–240 req/min (безопасно ниже лимита Startup 600 req/min), concurrency = 6 (`asyncio.Semaphore(6)`).
- **Обработка ошибок по гайду CMC:**
  - `429` (`1008` minute limit) → пауза 61 с + повтор.
  - `429` (`1011` IP limit) или `5xx` → exponential backoff с jitter (`1s, 2s, 4s, 8s, 16s`, max 5 попыток).
  - `403` (`1006` plan not authorized) или `401` (`1001`/`1002`) → немедленная остановка с понятным сообщением и записью в лог.
  - Проверка `status.error_code` даже при HTTP 200!
- **Автоматический `credit_ledger.json`:** каждый успешный запрос пишет строку `{endpoint, params_sanitized, timestamp, elapsed_ms, credit_count, response_sha256}` — суммарный расход кредитов совпадает с `GET /v1/key/info`!

### 9.2. Схема аналитического хранилища (DuckDB / Parquet)

```sql
-- 1. Еженедельные и ежемесячные снапшоты рейтингов (из /v1/cryptocurrency/listings/historical)
CREATE TABLE snapshots (
    snapshot_date DATE NOT NULL,          -- YYYY-MM-DD (воскресенья с 2013-04-28 + 1-е число месяца)
    cadence VARCHAR NOT NULL,             -- 'weekly' | 'monthly'
    cmc_id INTEGER NOT NULL,
    name VARCHAR,
    symbol VARCHAR,
    slug VARCHAR,
    cmc_rank INTEGER,
    num_market_pairs INTEGER,
    circulating_supply DOUBLE,
    total_supply DOUBLE,
    max_supply DOUBLE,
    infinite_supply BOOLEAN,
    date_added TIMESTAMP,
    last_updated TIMESTAMP,
    is_mineable BOOLEAN,
    platform_id INTEGER,                  -- NULL если native coin
    platform_name VARCHAR,
    price_usd DOUBLE,
    volume_24h_usd DOUBLE,
    market_cap_usd DOUBLE,
    percent_change_7d DOUBLE,
    PRIMARY KEY (snapshot_date, cadence, cmc_id)
);

-- 2. Полный справочник монет (мердж map active/inactive/untracked + v2/info + price-performance)
CREATE TABLE coins (
    cmc_id INTEGER PRIMARY KEY,
    name VARCHAR,
    symbol VARCHAR,
    slug VARCHAR,
    listing_status VARCHAR,               -- 'active' | 'inactive' | 'untracked'
    is_active BOOLEAN,
    category VARCHAR,                     -- 'coin' | 'token'
    platform_id INTEGER,
    platform_name VARCHAR,
    logo_url VARCHAR,
    date_added TIMESTAMP,
    date_launched TIMESTAMP,
    first_historical_data TIMESTAMP,
    last_historical_data TIMESTAMP,
    notice TEXT,
    notice_class VARCHAR,                 -- 'none' | 'migration' | 'exploit_collapse' | 'other'
    tags VARCHAR[],
    is_stablecoin BOOLEAN,
    is_wrapped BOOLEAN,
    infinite_supply BOOLEAN,
    website_domain VARCHAR,
    twitter_username VARCHAR,
    ath_usd DOUBLE,
    ath_timestamp TIMESTAMP,
    ath_drawdown_pct DOUBLE,
    migrated_to_id INTEGER,               -- NULL или целевой cmc_id из curated/migrations.json
    migration_verified BOOLEAN
);

-- 3. Глобальный макрорежим (из /v1/global-metrics/quotes/historical + fear-and-greed)
CREATE TABLE global_daily (
    metric_date DATE PRIMARY KEY,
    total_market_cap_usd DOUBLE,
    altcoin_market_cap_usd DOUBLE,
    total_volume_24h_usd DOUBLE,
    btc_dominance DOUBLE,
    eth_dominance DOUBLE,
    active_cryptocurrencies INTEGER,      -- NULL до 2019-05-10
    rolling_365d_mcap_max DOUBLE,
    cycle_ratio_c DOUBLE,                 -- total_market_cap / rolling_365d_mcap_max
    birth_regime VARCHAR,                 -- 'Euphoria' | 'Transition' | 'Winter'
    fear_greed_value INTEGER              -- доступен в более поздние годы
);

-- 4. Вычисленная таблица событий выживаемости (по каждому определению смерти и когорте)
CREATE TABLE survival_events (
    cmc_id INTEGER NOT NULL,
    cohort_scope VARCHAR NOT NULL,        -- 'top100' | 'top500' | 'all_universe'
    death_def VARCHAR NOT NULL,           -- 'hard' | 'rank' | 'economic'
    exclude_migrations BOOLEAN NOT NULL,
    exclude_stables BOOLEAN NOT NULL,
    entry_date DATE NOT NULL,
    exit_date DATE NOT NULL,
    duration_years DOUBLE NOT NULL,
    event_observed INTEGER NOT NULL,      -- 1 = dead, 0 = right-censored
    entry_rank INTEGER,
    peak_rank INTEGER,
    entry_mcap_usd DOUBLE,
    entry_pairs INTEGER,
    entry_turnover DOUBLE,
    birth_year INTEGER,
    birth_regime VARCHAR,
    birth_c DOUBLE,
    is_token BOOLEAN,
    platform_group VARCHAR,
    infinite_supply BOOLEAN,
    is_mineable BOOLEAN,
    PRIMARY KEY (cmc_id, cohort_scope, death_def, exclude_migrations, exclude_stables)
);
```

### 9.3. Контракт предрасчитанных JSON-бандлов (`web/public/data/`)
Чтобы сайт грузился мгновенно (без БД на сервере), `export_web.py` генерирует компактные типизированные JSON-файлы (общий вес **<3.5 MB raw / <700 KB gzip**):

| Файл | Назначение | Примерный размер |
|---|---|---|
| `summary.json` | Главные цифры для всех комбинаций `(scope × death_def × exclude_migrations × exclude_stables)`, метаданные заморозки, ссылки на квитанции | ~45 KB |
| `bump_top20.json` | Квартальные/месячные траектории всех монет, когда-либо входивших в Топ-20 (2013–2026), с координатами «надгробий» и причиной смерти | ~180 KB |
| `survival_curves.json` | Кривые KM (`t`, `s`, `ci_low`, `ci_high`, `at_risk`), медианы, RMST(5y/10y) по когортам, режимам и типам активов | ~350 KB |
| `lindy_weibull.json` | Параметры Вейбулла (`k`, `k_ci`, `lambda`, `lrt_p_value`, вердикт), сглаженный эмпирический риск `h(t)` по годам | ~80 KB |
| `cox_model.json` | Коэффициенты $\beta$, Hazard Ratios + 95% ДИ, p-values, базовая кривая $\hat{S}_0(t)$, метрики temporal validation (`c_index`, `brier_score`) — используется также на клиенте для живого скоринга любой монеты! | ~60 KB |
| `cohort_heatmap.json` | Матрица удержания по годам входа (`2013..2025` × `+1y..+10y`) с числом монет и макрорежимом | ~90 KB |
| `migration_matrix.json` | 7×7 матрицы $P^{(1)}$, $P_{\text{emp}}^{(3)}$, $(P^{(1)})^3$, доверительные интервалы Вильсона, Comeback Rate | ~120 KB |
| `pre_delisting.json` | Кривая Event Study ($T-52\text{w} \dots T$) для `num_market_pairs` и `vol/mcap` (медиана + IQR vs контрольная группа) + список топ-100 живых «Pre-Delisting Watchlist / Zombies» | ~150 KB |
| `survivorship_backtest.json` | Помесячные кривые капитала Point-in-Time Top-20 (оптимистичный + 0-recovery) vs Look-Ahead Top-20 (2014–2026) + декомпозиция по годам | ~85 KB |
| `graveyard_index.json` | Компактный индекс умерших монет из исторического Топ-1000 (~3 000–5 000 записей: id, name, symbol, birth, death, peak_rank, cause_tag, notice_excerpt, mini_sparkline) | ~900 KB |
| `knn_dead_twins.json` | Стандартизатор (`RobustScaler` median/IQR) + массив нормализованных векторов умерших монет по возрастным корзинам — позволяет считать **3 «Мёртвых двойника» прямо в браузере за <5 мс** даже для монеты, которую судья ввёл вживую через Keyless API! | ~750 KB |
| `coin_directory.json` | Лёгкий справочник для мгновенного автодополнения поиска (id, name, symbol, slug, rank, is_active) | ~450 KB |
| `provenance_manifest.json` | Метаданные всех эндпоинтов, SHA-256 хэши из `docs/proof/manifest.json`, статистика кредитов и отчёт `make verify` | ~40 KB |

> **Гениальный инженерный ход с `cox_model.json` + `knn_dead_twins.json`:**  
> Благодаря тому, что веса модели Кокса ($\beta$, $\hat{S}_0(t)$) и k-NN-индекс умерших монет лежат на клиенте, судья может выбрать **вообще любую** активную монету на CoinMarketCap (даже ту, которой не было в Топ-1000 на момент заморозки!) — наш Keyless-прокси подтянет её живую цену, возраст, ранг и число пар из `/public-api/v3/cryptocurrency/quotes/latest` + `/public-api/v2/cryptocurrency/info`, и браузер **мгновенно в реальном времени** рассчитает её персональное Актуарное свидетельство и найдёт 3 исторических «Мёртвых двойников»!

---

## 10. Спецификация фронтенда, UX и визуализаций

### 10.1. Визуальная система («Archival Actuarial Ledger»)
Чтобы выбить **14–15 из 15** за *Craft and clarity of the output*, отказываемся от дефолтного чёрно-неонового шаблона крипто-приложений в пользу эстетики институционального актуарного издания (*Financial Times* × *The Economist* × *Swiss Actuarial Table*):

- **Палитра:**
  - Фон страницы (архивная бумага): `#F7F4ED`
  - Поверхность карточек / сертификата: `#FFFFFF` с тонкой обводкой `#E2DDD2` (1px, без тяжёлых теней)
  - Основной текст (типографская тушь): `#161615`, вторичный `#5C5952`
  - **Актуарный вермильон (смертность / риск / надгробия):** `#C43B2B`
  - **Изумрудно-хвойный (выживание / Линди / устойчивость):** `#1B6B50`
  - **Охра / Янтарь (предупреждение / пре-делистинг / цензурирование):** `#B87314`
  - **Сланцевый синий (макрорежим / марковская проекция):** `#27567A`
- **Типографика:**
  - Заголовки и числа-заявления: `Newsreader` (редакционная антиква с характером).
  - Интерфейс и пояснения: `Inter`.
  - Все числа, таблицы, даты, SHA-256 и Provenance pills: `JetBrains Mono` с `font-variant-numeric: tabular-nums`.

### 10.2. Карта страниц и ключевых компонентов

#### A. Верхняя лента и глобальная панель методологии (присутствует на всех аналитических страницах)
- **Live Telemetry Ribbon (Keyless):**
  - Обновляется из `/api/cmc/live-ticker` (`GET /public-api/v1/global-metrics/quotes/latest`).
  - Показывает: `TRACKED: XX,XXX · ACTIVE: XX,XXX · INACTIVE: XX,XXX · BORN LAST 24H: +XXX · MODE: LIVE KEYLESS (0 CREDITS)`.
- **Global Methodology Controls (Sticky Bar):**
  - `Death Definition`: **[Hard: Delisted]** | `[Rank: 52w Exit]` | `[Economic: −95%]`
  - `Universe`: **[Top-100 Entrants]** | `[Top-500 Entrants]` | `[All Listed]`
  - Чекбоксы: `[✓] Excl. Stablecoins & Wrapped` · `[✓] Excl. Verified Migrations`
  - Кнопка справа: **`90s Judge Tour →`** (ведёт на `/judge`, яркая, но аккуратная).

#### B. Главная страница `/` — Интерактивный актуарный отчёт
1. **Hero Block + 13-Year Top-20 Bump Chart («Река надгробий»):**
   - **Две главные цифры над сгибом:**
     - Медианная жизнь монеты из Топ-100 (`X.Y лет`, 95% ДИ)
     - Вердикт Линди (`Weibull k = 0.XX`, `p < 0.001` — «Возраст снижает риск» / «Возраст не защищает»)
     - У обеих цифр — кликабельная **Provenance Pill** (`[listings/historical · 711 wks · sha256:…]`).
   - **Интерактивный D3 Bump Chart (2013–2026):**
     - Ось X: годы 2013–2026 (с мягкой подсветкой периодов криптозим и эйфории из `global_daily`).
     - Ось Y: ранги `#1` … `#20`.
     - Выжившие монеты выделены цветом; умершие уходят вниз и обрываются чётким символом надгробия `† YYYY-MM`.
     - Наведение подсвечивает всю 13-летнюю траекторию монеты; **клик по надгробию** открывает боковую панель **Autopsy & Receipt Drawer** с последним историческим снапшотом, записью в `inactive map`, текстом `notice` и кнопкой «Смотреть сырой JSON».
2. **Блок 2 — Тест Линди (Weibull Fit & Annual Hazard Curve):**
   - Левый график: кривые Каплана–Майера с полупрозрачными полосами 95% ДИ (Гринвуд) + пунктирная аппроксимация Вейбулла.
   - Правый график: **Кривая мгновенного риска $h(t)$ (вероятность умереть в следующем году) в зависимости от возраста монеты** + горизонтальный пунктир $k=1$ (отсутствие эффекта Линди).
   - Подграфик «Устойчивость вердикта»: мини-таблица значений $k$ и медианы сразу по всем 3 определениям смерти (показывает, что вывод не зависит от выбора порога).
3. **Блок 3 — Тепловая карта когорт (Cohort Retention) и Forest Plot модели Кокса:**
   - **SaaS-style Cohort Heatmap:** строки = год входа (`2013`…`2025`) с бейджем режима (`Euphoria` / `Winter`), столбцы = возраст (`+1y`…`+10y`). Клик по строке подсвечивает когорту на графике KM.
   - **Cox Hazard Ratio Forest Plot:** горизонтальные интервалы 95% ДИ вокруг вертикальной линии `HR = 1.0` (логарифмическая шкала) с понятными человеческими подписями («Вход в Эйфорию: ×1.XX риск», «Токен vs Native L1», «Бесконечная эмиссия», «Больше рыночных пар при старте»). Внизу — плашка **Out-of-Sample Temporal C-Index** (`0.XX` на 2022–2023).
4. **Блок 4 — Матрица миграции рангов S&P ($P_{ij}$) и тест марковской памяти:**
   - Тепловая матрица 7×7 с настраиваемым режимом: `[1-Year Empirical]` | `[3-Year Empirical]` | `[3-Year Markov P³]` | `[Memory Gap: Emp − P³]`.
   - Вынесенная акцентная карточка: **Шанс вернуться в Топ-100 после выпадения = X.X%**.
5. **Блок 5 — Опережающий сигнал делистинга (Event Study по `num_market_pairs`):**
   - График от `T − 52 нед` до `T = 0 (Death)`: медианная траектория `num_market_pairs` (индекс = 100 за год до смерти) и закрашенный IQR (P25–P75) vs стабильная линия выживших монет.
   - Интерактивная таблица **«Living Watchlist: High Pre-Delisting Similarity»** (монеты, которые прямо сейчас повторяют паттерн падения числа пар и просадки от ATH).
6. **Блок 6 — Симулятор премии за ошибку выжившего:**
   - Логарифмический график капитала ($10,000 вложенных в 2014 / 2018): *Honest Point-in-Time Top-20* (с вилкой liquidation vs zero-recovery) против *Look-Ahead Top-20*.
   - Переключатель года старта (`2014` | `2016` | `2018` | `2021`) и типа взвешивания (`Equal-Weight` | `Market-Cap Weight`).

#### C. Страница `/certificate` и `/certificate/[id]` — Актуарное свидетельство & Портфель
- **Вкладка 1: Свидетельство на монету (`Single Asset Certificate`):**
  - Мгновенный поиск по любому имени, тикеру или CMC ID (подсказки из `coin_directory.json` + возможность ввести любой активный ID для живого Keyless-запроса).
  - Визуально оформлено как **подлинное типографское страховое свидетельство** с номером полиса (`POLICY #CMC-<id>-2026`), печатью `LIVE KEYLESS VERIFIED` и датой:
    - Возраст монеты, год и макрорежим рождения, текущий ранг, число рыночных пар, просадка от ATH.
    - **Крупные вероятности выжить:** `1 Year: XX%` · `3 Years: XX%` · `5 Years: XX%` + спарклайн условной кривой выживания.
    - **Декомпозиция факторов риска (Waterfall):** какие признаки тянут риск вниз (возраст, ликвидность, пары), а какие вверх (режим рождения, токен, просадка).
    - **Блок «3 Мёртвых двойника (Dead Twins at Age X.Y yrs)»:** три карточки умерших монет с % сходства, их параметрами *в том же возрасте* и сроком жизни после этого момента (клик ведёт к их аутопсии).
    - Кнопки: **`Download PNG Certificate`**, **`Share to X (#BuildwithCMC)`** (автоматически формирует URL `/certificate/[id]` с красивой OG-картинкой!), **`Inspect Raw Keyless JSON`**.
- **Вкладка 2: Актуарная котировка портфеля (`Portfolio Mortality Quote`):**
  - Пресеты в 1 клик (`Classic BTC+ETH`, `2021 Altcoin Bag`, `2024–2025 New Narratives`) + ручное добавление до 10 монет с весами.
  - Вывод: ожидаемая доля выжившего капитала за 3/5 лет, ожидаемое количество выживших монет из $N$, «самое слабое звено» портфеля, вероятность потери хотя бы 1 актива, и визуальная полоса риска по каждой позиции.

#### D. Страница `/graveyard` — Крипто-кладбище и поиск аутопсий
- Фильтры: `Peak Rank` (Top-10 / Top-50 / Top-100 / Top-500 / All), `Death Year`, `Cause Tag` (`Migration`, `Exploit / Collapse`, `Liquidity Dry-Up`, `Silent Delisting`), `Platform`, `Search`.
- Сортируемая таблица с мини-спарклайном исторического ранга и `num_market_pairs`.
- Клик открывает **Модальное окно Аутопсии**: полная траектория цены/ранга/пар из `listings/historical`, текст `notice` из `v2/info`, дата `last_historical_data` из `map` и Provenance-квитанция.

#### E. Глобальный компонент Provenance (`ProvenancePill` + `ProvenanceDrawer`)
- У каждого ключевого числа и графика есть аккуратная кнопка-пилюля `ⓘ CMC API`.
- Клик открывает правый сайдбар с:
  - Точным методом и путём эндпоинта (например, `GET /v1/cryptocurrency/listings/historical`).
  - Параметрами запроса и точным JSON-путём к полю (`data[i].quote.USD.market_cap`).
  - Серверным `status.timestamp`, `status.credit_count`, `status.elapsed`.
  - Режимом получения (`Verified Startup Snapshot · sha256:...` или `Live Keyless Public API · 0 credits`).
  - Подсвеченным фрагментом реального сырого JSON-ответа + кнопкой копирования `curl`-команды для самостоятельной проверки.

---

## 11. Живой Keyless-слой и динамические OG-сертификаты

### 11.1. Серверный прокси `/api/cmc/*` (100% Keyless, 0 риска CORS и отката ключа)
Все живые запросы идут с Next.js Route Handlers на `https://pro-api.coinmarketcap.com/public-api/...` (без заголовка `X-CMC_PRO_API_KEY`, с `Accept: application/json` и `Accept-Encoding: gzip`):

1. **`GET /api/cmc/live-ticker`** → вызывает `/public-api/v1/global-metrics/quotes/latest`.
   - Кэш: `Cache-Control: s-maxage=120, stale-while-revalidate=600`.
   - Fallback при 429/сбое сети: возвращает последний замороженный снимок из `summary.json` с флагом `source: "cached_snapshot"` (приложение **никогда** не падает!).
2. **`GET /api/cmc/coin/[id]`** → параллельно вызывает:
   - `/public-api/v3/cryptocurrency/quotes/latest?id=<id>&skip_invalid=true`
   - `/public-api/v2/cryptocurrency/info?id=<id>&aux=urls,logo,description,tags,platform,date_added,notice,status&skip_invalid=true`
   - Нормализует `v3` массив `quote[]` → единый объект `usdQuote`, извлекает `cmc_rank`, `num_market_pairs`, `date_added`, `platform`, `tags`, `notice`, `status.timestamp`, `status.elapsed`.
   - Кэш: `s-maxage=60, stale-while-revalidate=300`.
3. **`GET /api/cmc/death-delta`** → вызывает `/public-api/v1/cryptocurrency/map?listing_status=inactive&sort=id&limit=1000&aux=first_historical_data,last_historical_data,is_active,status` (или проверяет целевой список монет из `Pre-Delisting Watchlist` через `/public-api/v3/cryptocurrency/quotes/latest?id=...` на переход `is_active === 0` или `num_market_pairs === 0`).
   - Показывает судье прямо на `/judge`: **«Новые смерти / переходы в inactive с момента заморозки датасета (9 декабря)»** — живое доказательство работы API в день судейства!

### 11.2. Динамическая генерация OG-карточек (`/api/og/certificate/[id]`)
- Реализована на `next/og` (`ImageResponse`, 1200×630 PNG).
- Содержимое карточки:
  - Шапка в стиле актуарного документа: `ACTUARY · CRYPTO LIFE TABLE CERTIFICATE · POWERED BY COINMARKETCAP DATA (2013–2026)`.
  - Название, тикер, ранг и возраст монеты.
  - Три крупные колонки: **1-Year Survival**, **3-Year Survival**, **5-Year Survival** + простая SVG-кривая выживания.
  - Строка **«Dead Twins at same age»** (3 тикера и годы их смерти).
  - Нижний колонтитул с хэшем датасета и `#BuildwithCMC`.
- На `/certificate/[id]` в `generateMetadata()` прописываются `openGraph.images` и `twitter.card = "summary_large_image"` → любая ссылка, расшаренная в X/Twitter, разворачивается в идеальную инфографику!

---

## 12. Доказательства (Receipts), Provenance, тестирование и воспроизводимость

Опыт победителей Round 1 (Elephant Tracks, Consensus) показывает, что судьи высоко награждают **инженерную доказуемость**:

### 12.1. Закоммиченные квитанции (`docs/proof/`)
В репозиторий коммитятся (без API-ключа в заголовках!):
- `docs/proof/key_info.json` — снимок `GET /v1/key/info` до и после бэкфилла.
- `docs/proof/listings_historical_2013_04_28.json` — самый первый день истории CMC (Топ-10).
- `docs/proof/listings_historical_2018_01_07.json` — пик пузыря 2018 года (Топ-100, включая будущих мертвецов).
- `docs/proof/listings_historical_2021_11_07.json` — пик цикла 2021 года (Топ-100).
- `docs/proof/map_inactive_sample.json` — реальный ответ `map?listing_status=inactive` с `last_historical_data`.
- `docs/proof/info_dead_coins_sample.json` — ответы `v2/info` с реальными полями `notice` (миграции и коллапсы).
- `docs/proof/global_metrics_historical_sample.json` — вырезка макрорежимов.
- `docs/proof/price_performance_sample.json` — вырезка ATH drawdown.
- `docs/proof/keyless_listings_latest_v3.json` — реальный keyless-ответ `v3` с массивом `quote[]`.
- `docs/proof/credit_ledger.json` — агрегированный журнал всех вызовов, суммарные кредиты по каждому эндпоинту.
- `docs/proof/manifest.json` — список всех proof-файлов с `sha256`, `endpoint`, `params`, `status.timestamp`, `status.credit_count`.

### 12.2. Команда воспроизводимости `make verify`
Любой судья может клонировать репозиторий **без API-ключа** и выполнить `make verify`:
1. Проверяет SHA-256 всех файлов в `docs/proof/` против `manifest.json`.
2. Запускает весь офлайн-набор `pytest` (**80–100+ тестов**):
   - Парсинг всех форматов CMC (`v1` dict `quote.USD`, `v3` list `quote[]`, строковый/числовой `error_code`, `null` до мая 2019).
   - Точность KM, Гринвуда и RMST на эталонных таблицах с ручным расчётом.
   - Восстановление параметра Вейбулла $k$ на синтетических данных ($k=0.6$, $k=1.0$, $k=1.5$) и проверку LRT.
   - Инварианты матрицы миграции (сумма строк = `1.0 ± 1e-9`, поглощение `Dead`, неотрицательность, границы Вильсона внутри `[0, 1]`).
   - Инварианты экспортированных JSON в `web/public/data/` (схема, отсутствие `NaN`/`Infinity`, монотонность $\hat{S}(t)$, непротиворечивость `summary.json` и квитанций).
3. Выполняет `npm run typecheck && npm run test` во фронтенде.

---

## 13. Маршрут `/judge` (90-секундный тур для жюри)

Специальная страница с интерактивным таймером-степпером (5 экранов по ~15–20 секунд), чтобы судья за полторы минуты увидел все 100 баллов:

- **Шаг 1 (0:00–0:15) — Главная неочевидная находка:**
  - Крупные верифицированные цифры: медианная жизнь Топ-100, вердикт теста Линди (Weibull $k$), и визуал судьбы когорты **Топ-100 января 2018 года** (*«сколько осталось в Топ-100 / сколько живо / сколько мертво»*).
- **Шаг 2 (0:15–0:35) — Аутопсия с криптографической квитанцией:**
  - Интерактивный клик по знаменитому надгробию 2018 года → рядом открывается реальный JSON из `listings/historical?date=2018-01-07`, запись `inactive` из `map` с `last_historical_data`, `notice` из `v2/info` и SHA-256 хэш квитанции.
- **Шаг 3 (0:35–0:55) — Проверка устойчивости (анти-подгонка):**
  - Встроенный переключатель 3 определений смерти (`Hard` / `Rank 52w` / `Economic −95%`) + тумблер `Exclude Migrations` → судья в 2 клика убеждается, что главный вывод (Линди и разрыв винтажей) держится на всех определениях, плюс видит `Out-of-Sample Temporal C-Index`.
- **Шаг 4 (0:55–1:15) — Живой Keyless-вызов прямо сейчас (работает после 9 декабря!):**
  - Кнопка **«Run Live Keyless Check»** → делает реальный запрос через `/api/cmc/death-delta` и `/api/cmc/coin/[id]`: показывает свежий серверный `status.timestamp` CMC API, статус новых деактиваций после заморозки и **в реальном времени** строит Актуарное свидетельство + 3 «Мёртвых двойников» для любой монеты, которую выберет судья (`SOL`, `DOGE`, `LINK` или произвольный тикер).
- **Шаг 5 (1:15–1:30) — Инженерная культура, бюджет и API Feedback:**
  - Сводная таблица всех использованных эндпоинтов CMC, реальный расход кредитов (`~16K / 450K`, <4% лимита), зелёный бейдж `make verify` (80+ тестов), ссылки на `docs/proof/` и превью главных пунктов `docs/api-feedback.md`.

---

## 14. Заготовка для `docs/api-feedback.md`

Организаторы отдельно подчеркнули, что ценят API feedback **«больше любого отдельного сабмита»**. Уже на старте (из сверки доков) у нас есть 10 конкретных, верифицированных пунктов; в процессе пробы и бэкфилла каждый пункт дополняется точным HTTP-запросом, телом ответа и измеренной статистикой:

1. **Несовместимость формы `quote` между `listings/historical` (v1) и `listings/latest` (v3):** один и тот же ресурс возвращает `quote` словарём (`quote.USD`) в историческом v1 и массивом (`quote: [{symbol: "USD", ...}]`) в v3 — вынуждает писать разный код парсинга для одного доменного объекта.
2. **Отсутствие схемы ответа у `GET /v3/cryptocurrency/listings/latest` в документации:** в OpenAPI-спеке `reference/endpoints/cryptocurrency__listings-latest.md` ответ описан заглушкой `type: object`, из-за чего разработчики и генераторы SDK не видят массив `quote[]` до первого живого вызова.
3. **Нет машиночитаемых полей причины деактивации и миграции:** у записей `listing_status=inactive` нет полей `deactivation_reason` (delisted / exploit / migrated / merged) и `successor_id` (`migrated_to`). Информация о миграциях хранится только в неструктурированном Markdown-поле `notice` в `/v2/cryptocurrency/info`.
4. **Три даты «рождения» без документированной семантики расхождений:** `date_added` (в `listings`/`info`), `date_launched` (в `info`) и `first_historical_data` (в `map`) расходятся для тысяч активов — приложим точную таблицу измеренных расхождений по нашему датасету.
5. **Ограниченность исторических `tags` в `listings/historical`:** документация указывает *«Currently only a mineable tag will be returned»* — из-за этого невозможно делать point-in-time анализ по категориям/секторам без look-ahead bias из текущего `v2/info`.
6. **Непоследовательный биллинг батчей кредитов:** 7 августа 2026 (`v3.0.5`) листинг-эндпоинты перевели на 1 кредит за **250** монет, но `/v1/cryptocurrency/listings/historical` остался на 1 кредите за **100** монет.
7. **Нестыковка числа Keyless-эндпоинтов в документации:** гайд `keyless-public-api.md` перечисляет 18 Standard + 17 DEX = 35 эндпоинтов, тогда как `changelog.md (v3.0.2)` указывает «19 Standard API endpoints».
8. **Опечатка в описании поля `market_cap` в `/v3/cryptocurrency/quotes/historical`:** в схеме описано как *"Number of market pairs available at the current historical interval"* (очевидно, copy-paste ошибка описания).
9. **Несогласованность рекомендаций трека и Startup-тарифа:** описание трека *Data and Visualisation* на DoraHacks рекомендует `exchange listings` (`/v1/exchange/listings/latest`), который на выданном хакатонном Startup-плане возвращает `403 (1006, Growth tier)`.
10. **Откат ключа Startup → Basic перед началом судейства (10–25 декабря):** проекты, которые вызывают Startup-эндпоинты в рантайме демо, ломаются именно в момент проверки судьями. Предложение CMC: оставлять хакатонным ключам read-only окно до конца судейства или явно предупреждать об этом в брифе.
11. *(Дополнить по результатам Day-0 пробы)* Фактические наблюдения по: наличию мёртвых ID в исторических снапшотах, работе `v2/info` на `inactive` ID, заголовкам CORS на `/public-api/*` и поведению `limit` на пагинации.

---

## 15. План реализации по фазам и чеклист сабмита

### Фаза 0 — Инфраструктура и Preflight (2–3 часа)
- [ ] Получить Startup-ключ через регистрацию на DoraHacks, проверить `GET /v1/key/info`.
- [ ] Инициализировать монорепо (`pipeline/` + `web/` + `docs/` + `Makefile` + `.env.example` + `.gitignore` с `reference/` и `.env`).
- [ ] Реализовать `cmc_client.py` (rate limiter, retry, credit ledger, `error_code` check) и прогнать `make probe` (Пробы A–E).
- [ ] Зафиксировать первые реальные наблюдения в `docs/api-feedback.md`.

### Фаза 1 — Полный исторический бэкфилл и квитанции (3–4 часа)
- [ ] Запустить `fetch_map.py` (`active` + `inactive` + `untracked`), `fetch_global.py` (daily 2013–2026 + Fear & Greed).
- [ ] Запустить `fetch_snapshots.py`: все 711+ еженедельных воскресений Топ-1000 с `2013-04-28` + ежемесячные расширенные срезы (1-е число месяца).
- [ ] Собрать все уникальные `cmc_id` из снапшотов и `map` → прогнать `fetch_metadata.py` (`v2/info` батчами по 250 с `skip_invalid=true`) и `fetch_supplement.py` (`price-performance-stats/latest` + `listings/new`).
- [ ] Сгенерировать и закоммитить `docs/proof/*.json`, `manifest.json` (SHA-256) и `credit_ledger.json`.

### Фаза 2 — Очистка данных, статистический движок и тесты (6–8 часов)
- [ ] Собрать DuckDB-склад (`build_warehouse.py`).
- [ ] Прогнать `detect_migrations.py`, вручную проаудировать кандидатов в Топ-300 и заполнить `pipeline/curated/migrations.json` + `exclusions.json`.
- [ ] Построить `survival_events` для всех 3 определений смерти (`hard`, `rank`, `economic`) с корректным правым цензурированием.
- [ ] Реализовать модули аналитики: `kaplan_meier.py`, `lindy_weibull.py`, `cox_vintage.py` (включая temporal out-of-sample C-index/Brier), `migration_matrix.py`, `pre_delisting.py`, `survivorship_bt.py`, `dead_twins.py`.
- [ ] Проверить реальные цифры! Убедиться, что главные инсайты осмысленны, устойчивы и не содержат артефактов данных.
- [ ] Написать `export_web.py` (генерация `web/public/data/*.json`) и **80+ pytest-тестов** + `make verify`.

### Фаза 3 — Веб-приложение, Editorial D3-визуализации и Keyless Live Layer (10–14 часов)
- [ ] Поднять Next.js 15 + Tailwind v4 + дизайн-систему *Archival Actuarial Ledger* (шрифты, цвета, `tabular-nums`, sticky `GlobalMethodologyBar`, `Live Telemetry Ribbon`).
- [ ] Реализовать Keyless Edge-прокси `/api/cmc/live-ticker`, `/api/cmc/coin/[id]`, `/api/cmc/death-delta` с кэшированием и fallback.
- [ ] Реализовать все 7 кастомных D3-графиков главной страницы `/` + `ProvenancePill` и `ProvenanceDrawer`.
- [ ] Реализовать `/certificate` и `/certificate/[id]` (живой скоринг, 3 «Мёртвых двойника», портфельный калькулятор) + `/api/og/certificate/[id]` (1200×630 PNG).
- [ ] Реализовать `/graveyard` (поиск, фильтры, аутопсия) и `/methodology`.

### Фаза 4 — `/judge`, полировка, деплой и сабмит (4–5 часов)
- [ ] Собрать `/judge` (90-секундный интерактивный тур из 5 шагов с живым Keyless-тестом).
- [ ] Задеплоить на Vercel, проверить **полную работу без API-ключа** (удалить/не задавать `CMC_PRO_API_KEY` на Vercel — гарантирует прохождение судейства 10–25 декабря!), проверить рендер OG-карточек в валидаторе.
- [ ] Проверить `git status` и всю историю коммитов на полное отсутствие секретов и ключа (`git grep` / gitleaks).
- [ ] Записать 90-секундное демо-видео по сценарию `/judge` (с чётким показом живых чисел, клика по надгробию, переключения 3 определений смерти, живого Keyless-запроса и генерации Актуарного свидетельства).
- [ ] Оформить `README.md` (главная цифра в шапке, таблица эндпоинтов CMC, доказательства вызовов, скриншоты, `make verify`) и финализировать `docs/api-feedback.md`.
- [ ] Опубликовать пост в X с `#BuildwithCMC`, видео/OG-карточкой BTC и ссылкой на сабмит DoraHacks (позитивный тон в адрес глубины архива CMC).
- [ ] Подать финальный сабмит на https://dorahacks.io/hackathon/coinmarketcap-api-202611 (трек **Data and Visualisation**) до **9 декабря 2026, 23:59 UTC**.

---

### Финальный чеклист соответствия правилам хакатона
- [ ] Публичный репозиторий на GitHub (не приватный).
- [ ] Нет API-ключа в коде, коммитах, логах и `docs/proof/*.json` (только `.env.example`).
- [ ] Рабочее задеплоенное демо (работает 100% без ключа на Keyless + frozen receipts) + резервное демо-видео.
- [ ] Явный список всех использованных эндпоинтов CMC API в `README.md` и на `/judge`.
- [ ] Видимое доказательство реального вызова API: код **и** реальные ответы (`docs/proof/*.json` + Provenance Drawer в UI).
- [ ] Подробный, честный `docs/api-feedback.md`.
- [ ] Выбран ровно один трек: **Data and Visualisation**.
- [ ] Пост в X/Twitter с хэштегом **#BuildwithCMC**, видео и ссылкой на сабмит в DoraHacks; URL поста вставлен в форму сабмита.
