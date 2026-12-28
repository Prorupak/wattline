# Wattline

Wattline is a portfolio demo of customer-facing energy analytics for homes and businesses. It reports daily electricity use in kWh and an estimated cost.

Every account and reading is fictional. The project has no link to any energy supplier.

## Status

The data foundation is complete: domain model, demo dataset, repository, service, API and tests. The dashboard is not built. The page at `/` only checks that the foundation works.

## Stack

- Next.js 16 (App Router, Cache Components), React 19 and Tailwind CSS 4
- TypeScript 6 in strict mode
- Zod for schemas, and date-fns with `@date-fns/utc` for calendar arithmetic
- Vitest, ESLint and Prettier

TypeScript stays below 6.1 because `eslint-config-next` requires it.

## Setup

You need Node.js 24.15 or later and pnpm 10. The app reads no environment variables and needs no accounts. `next build` downloads the Geist font from Google Fonts.

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

## Scripts

| Script                             | Purpose                                       |
| ---------------------------------- | --------------------------------------------- |
| `pnpm dev`                         | Start the development server                  |
| `pnpm build`, `pnpm start`         | Build for production, then serve the build    |
| `pnpm lint`                        | Run ESLint and fail on warnings               |
| `pnpm typecheck`                   | Generate the route types, then run `tsc`      |
| `pnpm test`, `pnpm test:watch`     | Run the tests once, or on every change        |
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

| Path                                 | Contents                                        |
| ------------------------------------ | ----------------------------------------------- |
| `src/features/accounts/domain`       | Account and tariff schemas                      |
| `src/features/energy-usage/domain`   | Reading schemas and pure calculations           |
| `src/features/energy-usage/data`     | Repository contract and the mock provider       |
| `src/features/energy-usage/services` | Usage service and view states                   |
| `src/lib`                            | Dates, currency, results and the API layer      |
| `src/server/composition.ts`          | The only place that chooses a provider          |
| `src/mocks`                          | Demo accounts, usage profiles and the generator |

Domain code cannot import React, Next.js, a chart library or an outer layer. ESLint enforces the rule, and it also bans `any`, type assertions, non-null assertions and `@ts-` comments.

The service expands readings into a timeline with one entry per day. The summary, the series and the daily history all come from that timeline, so their totals agree.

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

The service, the API and the page do not change. `tests/support/json-energy-repository.ts` is a small example that parses untrusted JSON.

## Testing

Run `pnpm test`. Expected values are worked out by hand, not computed by the code under test.

You can produce the empty and error states on demand:

- **Empty.** Request `acc-residential-01` from 2026-03-10 to 2026-03-16, which falls inside its meter outage.
- **Partial.** Request the same account for the whole of March 2026.
- **Provider failure.** Pass `failingRepository(new DataProviderError("…"))` from `tests/support/failing-repository.ts` to `EnergyUsageService`.

`toUsageViewState` maps a service result to a view state. The `loading` and `validation-failure` states are typed for a future client.
