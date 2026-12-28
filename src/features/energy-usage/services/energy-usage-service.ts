import type { Account, AccountId } from "@/features/accounts/domain/account";
import {
  containsRange,
  previousRange,
  type DateRange,
} from "@/lib/dates/date-range";
import {
  resolveSelection,
  type RangeSelection,
} from "@/lib/dates/range-selection";
import { err, ok, type Result } from "@/lib/result";
import {
  DataProviderError,
  type EnergyRepository,
} from "../data/repositories/energy-repository";
import type { PreviousPeriod } from "../domain/calculations/comparison";
import { buildSeries, type UsageSeries } from "../domain/calculations/series";
import {
  summarizePeriod,
  type UsageSummary,
} from "../domain/calculations/summary";
import { buildTimeline, type Timeline } from "../domain/calculations/timeline";

/** `summary`, `series` and `days` all derive from the same timeline. */
export type UsageReport = {
  account: Account;
  range: DateRange;
  summary: UsageSummary;
  series: UsageSeries;
  days: Timeline;
};

export type AccountNotFound = {
  kind: "account-not-found";
  accountId: AccountId;
};

export type OutOfCoverage = {
  kind: "out-of-coverage";
  requested: DateRange;
  coverage: DateRange;
};

/** `cause` is for server logs only. Never send it to a client. */
export type ProviderFailure = {
  kind: "provider-failure";
  cause: DataProviderError;
};

export type UsageError = AccountNotFound | OutOfCoverage | ProviderFailure;

/** Turns a provider failure into a result. Any other error is a bug and escapes. */
async function catchProviderFailure<T, E>(
  operation: () => Promise<Result<T, E>>,
): Promise<Result<T, E | ProviderFailure>> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DataProviderError) {
      return err({ kind: "provider-failure", cause: error });
    }
    throw error;
  }
}

export class EnergyUsageService {
  constructor(private readonly repository: EnergyRepository) {}

  listAccounts(): Promise<Result<readonly Account[], ProviderFailure>> {
    return catchProviderFailure(async () =>
      ok(await this.repository.getAccounts()),
    );
  }

  getAccount(
    accountId: AccountId,
  ): Promise<Result<Account, AccountNotFound | ProviderFailure>> {
    return catchProviderFailure(() => this.findAccount(accountId));
  }

  getUsage(
    accountId: AccountId,
    selection: RangeSelection,
  ): Promise<Result<UsageReport, UsageError>> {
    return catchProviderFailure<UsageReport, UsageError>(async () => {
      const found = await this.findAccount(accountId);
      if (!found.ok) return found;
      const account = found.value;

      const range = resolveSelection(selection, account.coverage);
      if (!containsRange(account.coverage, range)) {
        return err({
          kind: "out-of-coverage",
          requested: range,
          coverage: account.coverage,
        });
      }

      const [timeline, previous] = await Promise.all([
        this.loadTimeline(accountId, range),
        this.loadPreviousPeriod(account, range),
      ]);
      return ok({
        account,
        range,
        summary: summarizePeriod({ timeline, previous, pricing: account }),
        series: buildSeries(range, timeline),
        days: timeline,
      });
    });
  }

  private async findAccount(
    accountId: AccountId,
  ): Promise<Result<Account, AccountNotFound>> {
    const account = await this.repository.getAccount(accountId);
    return account === null
      ? err({ kind: "account-not-found", accountId })
      : ok(account);
  }

  private async loadTimeline(
    accountId: AccountId,
    range: DateRange,
  ): Promise<Timeline> {
    return buildTimeline(
      range,
      await this.repository.getReadings(accountId, range),
    );
  }

  private async loadPreviousPeriod(
    account: Account,
    range: DateRange,
  ): Promise<PreviousPeriod | null> {
    const previous = previousRange(range);
    if (!containsRange(account.coverage, previous)) return null;
    return {
      range: previous,
      timeline: await this.loadTimeline(account.id, previous),
    };
  }
}
