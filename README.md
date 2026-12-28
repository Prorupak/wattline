# Wattline

Wattline is an energy analytics dashboard for homes and small businesses. It shows how much electricity was used, roughly what it cost, and how complete the meter data behind those figures is.

It is an independent demonstration project. Every account and reading is fictional, and it has no link to any energy supplier.

![Overview of a home account in the light theme](screenshots/overview-light.webp)

## Screenshots

| Dark theme                                             | Business account                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| ![Overview, dark](screenshots/overview-dark.webp)      | ![Business overview](screenshots/overview-commercial.webp)                         |
| **Usage history**                                      | **Phone**                                                                          |
| ![Usage history table](screenshots/usage-history.webp) | <img src="screenshots/overview-mobile.webp" width="260" alt="Overview on a phone"> |

## Features

- **Consumption.** Total, daily average and peak day, with a comparison against the period before when both have enough data.
- **Estimated cost.** At the account's flat unit rate. It is labelled as an estimate, not a bill.
- **Date filtering.** 7, 30, 90 and 365-day presets and a custom range picker. The address holds the account and range, so a view can be shared, reloaded and reached with the back button.
- **Charts.** Daily, weekly or monthly bars, explored by pointer, touch or arrow keys.
- **Data quality.** A strip with one mark per day, plus the missing and estimated dates as text. Missing days are never shown as zero.
- **Usage history.** Sort, filter by reading quality and page through every day.
- **CSV export.** Every row that matches the filter, in the order on screen.
- **Themes and layouts.** Light, dark and system themes, from 320px phones to wide desktops.

Good ranges to try on the home account: March 2026 (partial), 10 to 16 March 2026 (empty) and July 2026 (contains a recorded zero).

## Architecture

- **Next.js 16 App Router** with Cache Components, React 19 and Tailwind CSS 4.
- **TypeScript 6 in strict mode.** ESLint bans `any`, type assertions, non-null assertions and `@ts-` comments.
- **Server-rendered data.** Pages are Server Components that call the service directly. Client components receive plain data and only handle interaction. None of them fetches.
- **Zod validation** at the edges: addresses, API parameters and provider data.
- **A repository contract** between the app and its data source.
- **A calculation engine** of pure functions. The service expands readings into one entry per day, and the summary, chart and table all come from that timeline, so they agree.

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

Domain code cannot import React, Next.js, a chart library or an outer layer. ESLint enforces that.

## Local setup

You need Node.js 24.15 or a later 24.x release, and pnpm 10. The app reads no environment variables and needs no accounts, database or external service.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:3000>.

| Script                     | Purpose                                             |
| -------------------------- | --------------------------------------------------- |
| `pnpm build`, `pnpm start` | Build for production, then serve the build          |
| `pnpm lint`                | Generate route types, then lint                     |
| `pnpm typecheck`           | Generate route types, then run `tsc`                |
| `pnpm test`                | Unit and component tests                            |
| `pnpm test:e2e`            | Browser tests against a production build            |
| `pnpm test:e2e:failure`    | Provider failure and retry, against a modified copy |
| `pnpm format:check`        | Check formatting                                    |

Before the first browser run, install the engines with `pnpm exec playwright install chromium firefox webkit`.

`pnpm install` warns that three plugins inside `eslint-config-next` do not declare support for ESLint 10. Linting runs and the rules apply. TypeScript stays below 6.1 because `eslint-config-next` requires it.

## Data assumptions

**Accounts.** Two fictional accounts, `acc-residential-01` (usually 8 to 15 kWh a day) and `acc-commercial-01` (about 200 kWh on a business day, about a fifth of that when closed).

**Dataset.** One reading per day from 2025-12-01 to 2026-11-30. A seeded generator builds it, then adds outages, lost days, estimated days and one true zero day per account. A test pins a hash of the result. The numbers are plausible, not measured.

**Dates.** A date is a calendar day in the meter's timezone, Europe/London. Ranges include both ends. Presets count back from the last day of data, not from today. A range that reaches outside the data is rejected, never shortened.

**Readings.** Stored as whole watt-hours. A missing reading has no value. A recorded zero is a real zero. Estimated readings count towards totals and are marked.

**Figures.**

- The daily average covers only days with data. If two days tie for the peak, the earlier one wins.
- Cost is the period total multiplied by one GBP rate (£0.285 per kWh for the home, £0.240 for the business), rounded once, half up, to the penny. It excludes taxes, standing charges and time-of-use rates.
- The comparison is between daily averages, and both periods need readings on at least 90% of their days. The 365-day preset has none, because the dataset holds one year.
- A series is daily up to 31 days, weekly up to 120 days and monthly beyond. Weeks start on Monday. The first and last buckets are cut to the range, marked with an asterisk, and not scaled up.

## API

Successful responses are `{ "ok": true, "data": … }`. Errors are `{ "ok": false, "error": { "code", "message", "details"? } }`. Responses are not cached.

| Endpoint                              | Returns                                        |
| ------------------------------------- | ---------------------------------------------- |
| `GET /api/accounts`                   | Both accounts                                  |
| `GET /api/accounts/[accountId]`       | One account                                    |
| `GET /api/usage?accountId=&from=&to=` | The account, summary, series and daily history |

| Code                    | Status | Cause                                                      |
| ----------------------- | ------ | ---------------------------------------------------------- |
| `VALIDATION_ERROR`      | 400    | A parameter is absent, repeated, malformed, or `to < from` |
| `ACCOUNT_NOT_FOUND`     | 404    | No account has the id                                      |
| `RANGE_OUT_OF_COVERAGE` | 422    | The range reaches outside the available data               |
| `INTERNAL_ERROR`        | 500    | Unexpected server error                                    |
| `PROVIDER_FAILURE`      | 502    | The data provider failed                                   |

A valid range without any data returns 200, with `summary.usage.kind` set to `"no-data"`.

## Replacing the mock data provider

The app reaches its data only through `EnergyRepository`, which has three methods: `getAccounts`, `getAccount` and `getReadings`.

1. Write a class in `src/features/energy-usage/data/providers` that implements `EnergyRepository`.
2. Parse each response with `accountSchema` and `energyReadingSchema`. Throw `DataProviderError` if the request or the parsing fails. The error screens depend on that type.
3. Add the class to the contract suite in `tests/energy-usage/repositories.test.ts`.
4. Create it in `src/server/composition.ts` in place of `MockEnergyRepository`.

The service, API and pages do not change. `tests/support/json-energy-repository.ts` is a small example that parses untrusted JSON. Choose a cache policy that suits the real source.

## Testing

Last run on Node 24.24:

| Suite                       | Result                                                                   |
| --------------------------- | ------------------------------------------------------------------------ |
| Unit and component (Vitest) | 259 passed                                                               |
| Browser (Playwright)        | 287 passed, 13 skipped: 60 tests on five projects                        |
| Failure and recovery        | 16 passed: 4 tests on desktop Chromium, mobile Chromium, Firefox, WebKit |

The five projects are desktop and mobile Chromium, desktop Firefox, and desktop and mobile WebKit. Skipped runs are tap tests on desktop and keyboard-order tests on phones.

Accessibility checks run inside the browser suite: axe scans with WCAG 2.2 A and AA rules in both themes, and keyboard flows that check for visible focus. They do not establish conformance.

Expected values in tests are worked out by hand, not computed by the code under test. The failure suite copies the project, swaps in a breakable composition root and builds that copy, so the released app has no failure switch.

## Deploying to Vercel

Import the repository in Vercel and keep the detected Next.js settings. No environment variables or `vercel.json` are needed. `engines.node` selects Node 24, and the lockfile selects pnpm. To use the exact pnpm version in `packageManager`, set `ENABLE_EXPERIMENTAL_COREPACK=1`.

On Vercel, social preview links use the production domain automatically. On another host, set `metadataBase` in `src/app/layout.tsx`.

## Limitations

- Simulated data only, with no supplier integration.
- No authentication, billing or payments.
- No screen reader has been used to review the pages.
- Not tested on a physical phone or in Safari itself. WebKit results come from automation.
- On a phone, one day in a year-long coverage strip is too narrow to tap exactly. The usage history table and the listed dates give the same information.
- History sorting, filtering and paging are not kept after a reload.
