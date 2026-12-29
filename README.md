# us-equity-market-calendar

[![npm](https://img.shields.io/npm/v/us-equity-market-calendar)](https://www.npmjs.com/package/us-equity-market-calendar)
[![downloads](https://img.shields.io/npm/dm/us-equity-market-calendar)](https://www.npmjs.com/package/us-equity-market-calendar)
[![CI](https://github.com/moshejs/us-equity-market-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/moshejs/us-equity-market-calendar/actions/workflows/ci.yml)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)
[![types](https://img.shields.io/npm/types/us-equity-market-calendar)](src/index.ts)

The **NYSE / NASDAQ** trading calendar — holidays (including Good Friday and Juneteenth), **1:00 p.m. early closes**, unscheduled closures (days of mourning, 9/11, Hurricane Sandy), trading-day navigation, and DST-aware session times. Zero dependencies, accurate from 1971 onward.

```
npm install us-equity-market-calendar
```

Ships ESM and CommonJS with TypeScript types, runs on Node 18+, browsers, Deno, Bun and edge runtimes (it only needs `Intl`).

## Why

Python has `pandas_market_calendars`; JavaScript had no maintained equivalent. Existing npm packages give you federal holidays or a stale hard-coded list, but not the *equity* calendar with its early closes and session hours. This computes it from the rules, including the years the rules changed, so historical backtests and future scheduling both get the right answer.

```ts
import { isTradingDay, nextTradingDay, isMarketOpen, sessionClose, nextMarketOpen } from "us-equity-market-calendar";

isTradingDay("2026-10-12");   // true  — Columbus Day: stocks trade (bonds don't)
isTradingDay("2026-04-03");   // false — Good Friday: stocks closed (bonds don't)

nextTradingDay("2026-07-02"); // "2026-07-06" — skips the Jul 3 holiday + weekend
sessionClose("2026-12-24");   // "13:00" — Christmas Eve early close
isTradingDay("2025-01-09");   // false — Day of Mourning for President Carter
isMarketOpen(new Date());     // true/false, DST-correct
nextMarketOpen();             // Date of the next 09:30 ET bell
```

## NYSE holidays 2027, 2028 and 2029

The stock market (NYSE and Nasdaq) is closed on:

| Holiday | 2027 | 2028 | 2029 |
|---|---|---|---|
| New Year's Day | Fri, Jan 1 | — | Mon, Jan 1 |
| Martin Luther King Jr. Day | Mon, Jan 18 | Mon, Jan 17 | Mon, Jan 15 |
| Washington's Birthday | Mon, Feb 15 | Mon, Feb 21 | Mon, Feb 19 |
| Good Friday | Fri, Mar 26 | Fri, Apr 14 | Fri, Mar 30 |
| Memorial Day | Mon, May 31 | Mon, May 29 | Mon, May 28 |
| Juneteenth | Fri, Jun 18 | Mon, Jun 19 | Tue, Jun 19 |
| Independence Day | Mon, Jul 5 | Tue, Jul 4 | Wed, Jul 4 |
| Labor Day | Mon, Sep 6 | Mon, Sep 4 | Mon, Sep 3 |
| Thanksgiving Day | Thu, Nov 25 | Thu, Nov 23 | Thu, Nov 22 |
| Christmas Day | Fri, Dec 24 | Mon, Dec 25 | Tue, Dec 25 |

It closes early, at 1 p.m. ET, on:

| Early close | 2027 | 2028 | 2029 |
|---|---|---|---|
| Day after Thanksgiving | Fri, Nov 26 | Fri, Nov 24 | Fri, Nov 23 |
| Independence Day | — | Mon, Jul 3 | Tue, Jul 3 |
| Christmas Eve | — | — | Mon, Dec 24 |

- **2027:** Juneteenth, Independence Day and Christmas fall on a weekend, so the market closes on the nearest weekday. Christmas Eve is the closure itself, not a half-day.
- **2028:** New Year's Day is a Saturday, and the NYSE does not move it to Friday, December 31, 2027. That Friday is a full trading day.
- **Trading days:** 251 in each of the three years.

These are the library's own output, tested against the [NYSE's published calendar](https://www.nyse.com/trade/hours-calendars) (read 2026-12-29). A closure announced later, such as a day of mourning, is not included.

## Compared with

| | us-equity-market-calendar | [`nyse-holidays`](https://www.npmjs.com/package/nyse-holidays) | Federal-holiday libraries |
|---|---|---|---|
| Regular NYSE holidays (Good Friday, Juneteenth) | ✅ | ✅ | ❌ wrong calendar: Columbus and Veterans Day close banks, not stocks; Good Friday is missing |
| Unscheduled closures (days of mourning, 9/11, Sandy) | ✅ | ❌ (Jan 9, 2025 reads as open) | ❌ |
| Early closes (1 p.m. half-days) | ✅ | ❌ | ❌ |
| Trading-day math (next, previous, add, count) | ✅ | ❌ | ❌ |
| Session times and DST-aware `isMarketOpen` | ✅ | ❌ | ❌ |
| Runtime dependencies | 0 | `dayjs` | varies |
| Last release | 2026 | 2022 | — |

## Recipes

**Run a job only on trading days** (cron fires every weekday; the guard skips holidays):

```ts
import { isTradingDay } from "us-equity-market-calendar";

const todayET = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
if (!isTradingDay(todayET)) process.exit(0); // e.g. Thanksgiving, or a day of mourning
```

**Schedule around the bell**, including early closes:

```ts
import { isMarketOpen, nextMarketOpen, nextMarketClose } from "us-equity-market-calendar";

const wakeAt = isMarketOpen() ? nextMarketClose() : nextMarketOpen();
setTimeout(runJob, wakeAt.getTime() - Date.now());
```

**Walk a backtest over real sessions:**

```ts
import { getTradingDays, getSession } from "us-equity-market-calendar";

for (const day of getTradingDays("2024-01-01", "2024-12-31")) { // 252 sessions
  const { open, close, earlyClose } = getSession(day)!;
  // fetch bars between open and close; earlyClose flags the 1 p.m. days
}
```

**Settlement and expiry offsets:**

```ts
import { addTradingDays, previousTradingDay } from "us-equity-market-calendar";

addTradingDays("2026-07-02", 1);   // "2026-07-06": T+1 skips the Jul 3 holiday and the weekend
previousTradingDay("2026-04-03");  // "2026-04-02": last session before Good Friday
```

## API

Dates are `"YYYY-MM-DD"` strings or `Date` objects. A `Date` passed as a *date* is read by its **UTC** calendar day; build one with `new Date("2026-07-02")` or `Date.UTC(...)`, not `new Date(2026, 6, 2)`, which is local midnight and can land on the previous UTC day east of Greenwich. Functions that take an *instant* (`isMarketOpen`, `nextMarketOpen`, `nextMarketClose`) convert it to New York time themselves.

**Calendar**

- **`getHolidays(year)`** → `{ date, name, kind }[]`, every full closure. `kind` is `"regular"` for a recurring holiday or `"special"` for an unscheduled closure.
- **`getEarlyCloses(year)`** → `{ date, name, closeTimeET }[]`. `closeTimeET` is `"13:00"` (`"14:00"` before 1993).
- **`isHoliday(date)`** / **`isEarlyClose(date)`** → the entry or `null`.
- **`isTradingDay(date)`**: a weekday that is not a full closure.
- **`nextTradingDay` / `previousTradingDay` / `addTradingDays(date, n)`**.
- **`getTradingDays(from, to)`** / **`countTradingDays(from, to)`**: both ends inclusive.

**Sessions**

- **`sessionOpen(date)`** / **`sessionClose(date)`** → `"HH:MM"` ET, or `null` on a non-trading day.
- **`getSession(date)`** → `{ date, open, close, openET, closeET, earlyClose }` with `open`/`close` as `Date` instants, or `null`.
- **`isMarketOpen(instant?)`**: whether the regular session is open at that instant.
- **`nextMarketOpen(instant?)`** / **`nextMarketClose(instant?)`** → the next bell strictly after `instant` (default: now).

These functions cover the regular session only. America/New_York DST is handled through the built-in `Intl` API.

**Extended hours, by exchange** (opt-in, trade dates from 2026-12-07)

- **`getExchangeSessions(date, exchange)`** → the day's `{ exchange, session, date, open, close, openET, closeET }[]` in order, empty on a non-trading day.
- **`currentSession(exchange, instant?)`** → the session running now, or `null`.
- **`isSessionOpen(exchange, session, instant?)`**: `session` is `"overnight"`, `"early"`, `"core"`, `"late"` or `"any"`.

```ts
import { currentSession, isSessionOpen } from "us-equity-market-calendar";

const tuesday10pm = new Date("2026-12-09T03:00:00Z");
isSessionOpen("Nasdaq", "overnight", tuesday10pm); // true
currentSession("NYSE Arca", tuesday10pm)?.date;    // "2026-12-09": it trades for Wednesday
isSessionOpen("NYSE", "any", tuesday10pm);         // false: no overnight session on the NYSE itself
```

| ET | overnight | early | core | late |
|---|---|---|---|---|
| Nasdaq, NYSE Arca | 9 p.m.–4 a.m. | 4–9:30 a.m. | 9:30 a.m.–4 p.m. | 4–8 p.m. |
| NYSE American, NYSE National, NYSE Texas | — | 7–9:30 a.m. | 9:30 a.m.–4 p.m. | 4–8 p.m. |
| NYSE (NYSE-listed securities) | — | — | 9:30 a.m.–4 p.m. | — |

- None of these exchanges trades from 8 to 9 p.m. ET.
- An overnight session belongs to the trade date it ends on: Monday's starts on Sunday evening. There is none on the evening before a holiday; trading resumes at 9 p.m. on the holiday itself, or on Sunday if a weekend follows.
- On 1 p.m. early-close days the late session ends at 5 p.m.
- Sources, checked 2026-12-21: [NYSE hours](https://www.nyse.com/trade/hours-calendars), [NYSE Arca memo RM-26-08](https://www.nyse.com/publicdocs/nyse/markets/nyse-arca/rule-interpretations/2026/Extended_Hours_Trading_%28Arca_Equities%29_%2811.10.2026%29.pdf), [Nasdaq's Night Session rule](https://www.federalregister.gov/d/2026-24965), [Nasdaq holiday alert](https://www.nasdaqtrader.com/TraderNews.aspx?id=ETA2026-79).
- Not modeled: other venues (Nasdaq Texas, PSX, Cboe and others), pre-opening order entry, early trading of Nasdaq-listed and other non-NYSE-listed securities on the NYSE, and extended hours before 2026-12-07, which throw `RangeError`.

Supported years are `MIN_YEAR` (1971) to `MAX_YEAR` (2200). Every function throws `RangeError` for a date outside that range or a malformed one.

## Correctness

- **1971 to today** reproduces what the NYSE actually did:
  - **Rule changes**: MLK Day from 1998, Juneteenth from 2022, Election Day closures through 1980, 2 p.m. half-days before 1993, July half-days from 1995, and the move of the Thursday-July-4 half-day from July 5 to July 3 in 2013.
  - **Session hours**: a 3:30 p.m. close until October 1974 and a 10:00 a.m. open until September 1985.
  - **Every unscheduled closure and early close**: presidential funerals and days of mourning, the 1977 blackout, Hurricanes Gloria and Sandy, and 9/11.
- **Cross-checked**: every trading day and early-close time from 1971 to 2040 is tested against [`exchange_calendars`](https://github.com/gerrymanoim/exchange_calendars), an independent implementation. The 2025–2029 output also matches the NYSE's published calendar.
- **Future years** apply today's rules. A closure the exchange hasn't announced yet (such as a day of mourning) can't be known in advance, so upgrade when one is announced.

## Related

The bond-market counterpart is [`sifma-holidays`](https://github.com/moshejs/sifma-holidays) (Columbus/Veterans Day closes, 2 p.m. early closes, T+1 settlement). Part of a markets toolkit: [`fx-value-date`](https://github.com/moshejs/fx-value-date) · [`32nds`](https://github.com/moshejs/32nds) · [`day-count`](https://github.com/moshejs/day-count) · [`newyorkfed`](https://github.com/moshejs/newyorkfed).

## Author

Built by **[Moshe Malka](https://moshemalka.com)** — engineering leader in New York City. Studio work at [Quentin.Code](https://www.quentin.software/).

MIT © Moshe Malka
