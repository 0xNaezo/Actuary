# Actuary: сценарий демо-видео (~2:00)

Озвучка на английском (судьи международные), режиссура на русском. ~305 слов: при темпе
150 слов/мин это около 2:00, при 160 около 1:55. Все цифры сверены с `web/public/data/summary.json` и README.

## Перед записью

- Разрешение 1920×1080, масштаб браузера 110–125%, чтобы цифры читались на телефоне.
- Заранее открыть и прогреть вкладки: `/`, `/certificate/24478` (PEPE), `/graveyard`. Сертификат
  тянет данные из CMC вживую: дождаться печати **Alive, fetched live**, а не *Frozen snapshot*.
- Терминал с уже прогнанным `make verify` (зелёный вывод) для кадра в сцене 7.
- Курсор двигать медленно, без резких прыжков. Озвучку писать отдельно и подкладывать под видео.

## Сценарий

### 1. Хук · 0:00–0:13

**Экран:** главная `/`, первый экран. Заголовок «Half of all cryptocurrencies are dead within
1.4 years», справа Life table. Медленный наезд на таблицу.

> Insurers price lives with mortality tables. Crypto never had one, so we built it. Actuary treats
> every coin CoinMarketCap ever listed as a life. Half of them are dead within seventeen months.

### 2. Почему только CMC · 0:13–0:27

**Экран:** абзац под заголовком (39,420 coins / 26,805 died), лента живых цифр CMC сверху.

> This is only possible with CMC. Most vendors forget delisted coins, so every backtest inherits
> survivorship bias. CMC keeps its dead: twenty-six thousand of them, with
> listing date, last price, and often a note on what killed them.

### 3. Кривая выживания и Lindy · 0:27–0:47

**Экран:** секция «How long coins live»: ведём курсором по кривой Kaplan–Meier, всплывают
значения на 1/3/5 годах. Переключаем тумблер миграций или стейблкоинов, кривая перестраивается.
Скролл к «The older a coin gets, the safer it is», график риска по возрасту.

> Sixty percent survive their first year. Twenty-eight percent make it to three. Only one in seven
> reaches five. But age helps: a fresh listing has a forty percent chance of dying this year, a
> five-year-old twenty-three. That's the Lindy effect: every year survived makes the next one
> safer.

### 4. Год листинга и зомби · 0:47–1:01

**Экран:** heatmap «Listing year» (подсветить строки 2018 и 2023), затем «Coins that barely
trade» и Zombie watchlist.

> Vintage matters too. Sixty-two percent of 2018 listings survived three years. For 2023, just
> fifteen. And 538 coins still marked active trade on a single pair, with under a thousand dollars
> a day. Formally alive, economically dead.

### 5. Сертификат · 1:01–1:26 (главная сцена)

**Экран:** в поиске на главной печатаем «PEPE», выбираем, переход на `/certificate/24478`.
Шапка «Actuarial Certificate» с печатью «Alive, fetched live». Три плашки 1 / 3 / 5 years,
спарклайн, блок «What moves its risk», затем «Dead twins». Навести на кнопку «Share on X» (не постить), показать карточку для X.
Если успеваем: 2 секунды на Portfolio quote.

> Now make it personal. Search any living coin, say PEPE. Its data comes live from the CMC API; the
> model runs right in your browser. You get an Actuarial Certificate: the odds it's
> still listed in one, three and five years, what drives its risk, and its three dead twins: coins
> that looked just like it at birth, and died. Share it on X, or quote a whole portfolio.

### 6. Кладбище · 1:26–1:39

**Экран:** `/graveyard`, в поиске «BitConnect», открыть карточку: даты рождения и смерти,
причина `exploit / collapse`.

> The graveyard lists every dead coin with its cause: quietly untracked, liquidity dry-up,
> migration, exploit or collapse. BitConnect lived a year and a half. Roughly average.

### 7. Чеки · 1:39–1:55

**Экран:** клик по бейджу **ⓘ CMC** у любого графика, выезжает Provenance drawer: endpoint,
параметры, сырой JSON, SHA-256. Кадр терминала с зелёным `make verify`. Кадр
`docs/api-feedback.md`.

> Every number has a receipt. Click any CMC badge: the exact call, its parameters, the raw
> response, hashed. One command re-checks them all, no API key needed. And along the way we filed
> nineteen pieces of API feedback for the CMC team.

### 8. Финал · 1:55–2:02

**Экран:** обратно на hero или чистый титр: **Actuary**, ссылка на демо, `#BuildwithCMC`.

> Actuary. Life tables for crypto, built on CoinMarketCap. Check the odds before you buy.

## Если не влезаете в 130 секунд

Резать в таком порядке: сцена 4 целиком (−14 с), затем «or quote a whole portfolio» и
«for the CMC team» (−3 с).

## Если остаётся время

Вставка после сцены 7, повышает доверие у технических судей (+8 с):

> We're honest about limits: out of sample the model ranks risk well, but it's optimistic for
> recent listings, and the certificate says so.
