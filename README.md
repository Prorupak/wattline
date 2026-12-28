# Wattline

Wattline is a portfolio demo of customer-facing energy analytics for homes and businesses. It reports daily electricity use in kWh and an estimated cost.

Every account and reading is fictional. The project has no link to any energy supplier.

## Status

The demo is interactive: date presets and a custom range picker, an explorable consumption chart, sortable and filterable history with CSV export, light and dark themes and responsive layouts.

## Pages

| Route      | Shows                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| `/`        | Total use, estimated cost, daily average, peak day, consumption chart and data quality |
| `/usage`   | Every day of the period, with consumption and reading quality                          |
| `/account` | Account, meter, tariff and data coverage                                               |

The address holds the context, so a view can be shared, reloaded and reached with the back button:

| Address                                                           | Shows                                 |
| ----------------------------------------------------------------- | ------------------------------------- |
| `/`                                                               | First account, latest 30 days of data |
| `/?account=acc-commercial-01`                                     | Another account                       |
| `/?account=acc-residential-01&from=2026-11-01&to=2026-11-30`      | An exact range, both ends included    |
| `/usage?account=acc-residential-01&from=2026-03-01&to=2026-03-31` | History for a month with gaps         |

Good ranges to try on the home account: March 2026 (partial), 10 to 16 March 2026 (empty) and July 2026 (contains a recorded zero).

## Using the pages

**Date range.** The 7, 30, 90 and 365-day presets count back from the last day of the account's data, not from today. A preset writes its dates into the address, and the control works out which preset, if any, those dates match. The custom picker has a calendar and two date fields. It changes nothing until Apply, and it rejects a range that is incomplete, reversed or outside the data. A range is never shortened to fit. Switching accounts keeps the dates; if the new account does not cover them, the page says so.

While a new selection loads, the old results stay in place, dimmed and inactive, with a message naming what is coming.

**Chart.** Point at or tap a bar, or focus the chart and use the left and right arrow keys. Each bar gives its dates, total, the days with readings, and how many were estimated or missing. An asterisk marks a week or month that the range cuts short. Its total covers only the days inside the range and is not scaled up.

**Data quality.** The strip under the chart has one mark per day. Point at or tap a mark for its date. From the keyboard the strip is one slider. Missing and estimated dates are also listed as text.

**Usage history.** Sort by date or consumption, filter by reading quality, and show 15, 25 or 50 rows a page. Days without a reading sort last in both directions. These choices last for the visit and are not in the address.

**CSV export.** Downloads every row that matches the filter, in the order on screen, as `wattline-demo-<reference>-<from>_<to>.csv`:

```text
Date,Consumption (kWh),Reading quality
2026-03-28,13.031,Measured
2026-03-18,,No reading
```

A missing reading has an empty value and a recorded zero is `0`. The file is built in the browser, holds no personal details and no cost, and all of its data is fictional. Text that a spreadsheet could read as a formula is prefixed with an apostrophe.

## Stack

- Next.js 16 (App Router, Cache Components), React 19 and Tailwind CSS 4
- TypeScript 6 in strict mode
- Zod for schemas, and date-fns with `@date-fns/utc` for calendar arithmetic
- Recharts, react-day-picker, Phosphor icons and the `geist` font package
- Vitest, React Testing Library, Playwright, ESLint and Prettier

TypeScript stays below 6.1 because `eslint-config-next` requires it.

`pnpm install` warns that three plugins inside `eslint-config-next` do not declare support for ESLint 10. Linting runs and the rules apply, so the versions are left as they are.

## Setup

You need Node.js 24.15 or later and pnpm 10. The app reads no environment variables and needs no accounts.

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Before the first `pnpm test:e2e`, run `pnpm exec playwright install chromium`.

## Scripts

| Script                             | Purpose                                       |
| ---------------------------------- | --------------------------------------------- |
| `pnpm dev`                         | Start the development server                  |
| `pnpm build`, `pnpm start`         | Build for production, then serve the build    |
| `pnpm lint`                        | Run ESLint and fail on warnings               |
| `pnpm typecheck`                   | Generate the route types, then run `tsc`      |
| `pnpm test`, `pnpm test:watch`     | Run the tests once, or on every change        |
| `pnpm test:e2e`                    | Build, serve and run the Playwright flows     |
| `pnpm format`, `pnpm format:check` | Format the files, or report unformatted files |

## Architecture

```mermaid
flowchart TD
  Page["Server Components<br/>src/app"] --> Service
  Routes["Route handlers<br/>src/app/api"] --> Api["API handlers<br/>src/lib/api"]
  Api --> Service["EnergyUsageService"]
  Service --> Domain["Domain schemas and calculations"]
  Service --> Contract["EnergyRepository interface"]
  Mock["MockEnergyRepository"] -. implements .-> Contract
  Future["Future API provider"] -. implements .-> Contract
  Mock --> Dataset["Demo dataset<br/>src/mocks"]
  Composition["src/server/composition.ts"] -- creates --> Mock
  Composition -- creates --> Service
```

| Path                                     | Contents                                        |
| ---------------------------------------- | ----------------------------------------------- |
| `src/app/(dashboard)`                    | The three pages, their layout and error screen  |
| `src/components`                         | Brand, shell, theme, navigation and notices     |
| `src/features/accounts`                  | Account schemas, URL parameters and components  |
| `src/features/energy-usage/domain`       | Reading schemas and pure calculations           |
| `src/features/energy-usage/data`         | Repository contract and the mock provider       |
| `src/features/energy-usage/services`     | Usage service and view states                   |
| `src/features/energy-usage/presentation` | Display formatting and view models              |
| `src/features/energy-usage/components`   | Filters, overview, chart, summary and history   |
| `src/lib`                                | Dates, currency, results and the API layer      |
| `src/server/composition.ts`              | The only place that chooses a provider          |
| `src/mocks`                              | Demo accounts, usage profiles and the generator |

Domain code cannot import React, Next.js, a chart library or an outer layer. ESLint enforces the rule, and it also bans `any`, type assertions, non-null assertions and `@ts-` comments.

The service expands readings into a timeline with one entry per day. The summary, the series and the daily history all come from that timeline, so their totals agree.

### Frontend

Pages are Server Components that call `EnergyUsageService` directly, not the API. Each page renders from one `UsageReport`, so its figures, chart, table and quality counts agree. `loadUsage` turns the address into a view state, and the page handles every state.

Client components handle the interaction: the chart and coverage strip, the date filter, the history table, the account selector, the navigation and the theme control. They receive plain data and either write the address or re-present what the server sent. None of them fetches.

One provider holds the transition that every selection change goes through, so results know when they are out of date. Dates that a client component renders on first load are written on the server, because Node and browsers can word them differently.

### Design system

Tokens live in `src/app/globals.css`. Each colour is declared once with `light-dark()`. The theme control sets `data-theme` on `<html>`, a small script applies a saved choice before the first paint, and "System" removes the attribute. Estimated readings are hatched and missing days are dashed, so neither depends on colour.

### Dates

A date is a calendar day in the meter's local timezone, Europe/London, stored as `YYYY-MM-DD`. Ranges include both ends. Date arithmetic runs in UTC, so the server's timezone and clock changes have no effect.

The 7, 30, 90 and 365-day presets count back from the last day of the account's coverage, not from today. A range that reaches outside coverage is rejected, never shortened.

### Caching

API routes run on every request and send `Cache-Control: no-store`. The mock is cheap to query. When you add a real provider, choose a cache policy that suits it.

## Dataset

Each account has 365 daily records, from 2025-12-01 to 2026-11-30.

| Account              | Pattern                                                                   |
| -------------------- | ------------------------------------------------------------------------- |
| `acc-residential-01` | Usually 8 to 15 kWh a day. Higher at weekends and in winter.              |
| `acc-commercial-01`  | About 200 kWh on a business day. About a fifth of that when it is closed. |

A seeded generator multiplies a base load by a weekend factor, a monthly factor and a small daily variation. Events in `src/mocks/fixtures/usage-profiles.ts` then add outages, lost days, estimated days, one true zero day per account and unusually high days. The numbers are plausible, not measured.

A test pins a hash of the dataset. If you change the data on purpose, update the hash in `tests/mocks/demo-dataset.test.ts`.

## Consumption and cost

- Consumption is stored as whole watt-hours per day. `toKwh` converts it to kWh.
- A missing reading has no consumption value. A recorded zero is a real value of zero.
- The daily average covers only the days with data. If two days tie for the peak, the earlier one wins.
- The percentage change compares daily averages, and both periods need data for at least 90% of their days. Otherwise the response gives the reason that no comparison is available. The 365-day preset has no comparison because the dataset holds one year.
- There is no chart overlay of the previous period. The service returns only its total, so an overlay would need a second series.
- A series is daily up to 31 days, weekly up to 120 days and monthly beyond that. Weeks start on Monday, and the first and last buckets are cut to the range.
- Cost is an estimate, not an invoice. It is the period total multiplied by one flat rate, rounded once, half up, to the penny. It excludes taxes, standing charges and time-of-use rates. The demo rates are £0.285 per kWh for the home and £0.240 for the business.

## API

Successful responses have the form `{ "ok": true, "data": … }`. Errors have the form `{ "ok": false, "error": { "code", "message", "details"? } }`.

| Endpoint                              | Returns                                        |
| ------------------------------------- | ---------------------------------------------- |
| `GET /api/accounts`                   | Both accounts                                  |
| `GET /api/accounts/[accountId]`       | One account                                    |
| `GET /api/usage?accountId=&from=&to=` | The account, summary, series and daily history |

```bash
curl "http://localhost:3000/api/usage?accountId=acc-residential-01&from=2026-11-01&to=2026-11-30"
```

| Code                    | Status | Cause                                              |
| ----------------------- | ------ | -------------------------------------------------- |
| `VALIDATION_ERROR`      | 400    | A parameter is absent or malformed, or `to < from` |
| `ACCOUNT_NOT_FOUND`     | 404    | No account has the id                              |
| `RANGE_OUT_OF_COVERAGE` | 422    | The range reaches outside the available data       |
| `INTERNAL_ERROR`        | 500    | Unexpected server error                            |
| `PROVIDER_FAILURE`      | 502    | The data provider failed                           |

A valid range without any data returns 200, with `summary.usage.kind` set to `"no-data"`.

## Replace the mock with a real API

1. Write a class in `src/features/energy-usage/data/providers` that implements `EnergyRepository`.
2. Parse each response with `accountSchema` and `energyReadingSchema`. Throw `DataProviderError` if the request or the parsing fails.
3. Add the class to the contract suite in `tests/energy-usage/repositories.test.ts`.
4. Create the class in `src/server/composition.ts` in place of `MockEnergyRepository`.

The service, the API and the pages do not change. `tests/support/json-energy-repository.ts` is a small example that parses untrusted JSON.

## Testing

Run `pnpm test` for unit and component tests, and `pnpm test:e2e` for the browser flows. Expected values are worked out by hand, not computed by the code under test.

Last run, on Node 24.24: 256 unit and component tests passed, and 36 Playwright runs passed (18 flows on desktop and mobile Chromium). The same 18 flows also passed once on desktop Firefox and WebKit, which the default configuration does not include.

You can produce the empty and error states on demand:

- **Empty.** Request `acc-residential-01` from 2026-03-10 to 2026-03-16, which falls inside its meter outage.
- **Partial.** Request the same account for the whole of March 2026.
- **Outside the data.** Request any date after 2026-11-30.
- **Provider failure.** Pass `failingRepository(new DataProviderError("…"))` from `tests/support/failing-repository.ts` to `EnergyUsageService`. The app has no switch for it. `tests/energy-usage/recovery.test.ts` covers a failure that succeeds on retry.

`toUsageViewState` maps a service result to a view state. `loading` is each page's skeleton, and `validation-failure` covers an address that cannot be read.

## Known limitations

- No screen reader has been used to review the pages. Keyboard use and ARIA roles are tested.
- On a phone, one day in a year-long coverage strip is too narrow to tap exactly. The listed dates and the history table give the same information.
- The comparison is a summary only, with no overlay.
- History sorting, filtering and paging are not kept after a reload.
