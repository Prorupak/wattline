import {
  parseDashboardParams,
  type SearchParams,
} from "@/features/accounts/dashboard-params";
import { loadAccount } from "@/features/accounts/load-account";
import type { AccountId } from "@/features/accounts/domain/account";
import type { DateRange } from "@/lib/dates/date-range";
import type { EnergyUsageService } from "../services/energy-usage-service";
import {
  toUsageViewState,
  type ResolvedUsageViewState,
  type UsageViewState,
} from "../services/usage-view-state";

/** A server load never ends in `loading`. That state is the page's fallback. */
export type LoadedState = Exclude<UsageViewState, { status: "loading" }>;

export type LoadedUsage = {
  state: LoadedState;
  accountId?: AccountId;
  /** What the date filter offers. Absent when no account can be read. */
  coverage?: DateRange;
};

function coverageOf(state: ResolvedUsageViewState): DateRange | undefined {
  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return state.report.account.coverage;
    case "out-of-coverage":
      return state.coverage;
    case "not-found":
    case "provider-failure":
      return undefined;
  }
}

/** Turns a page's query string into the state the page renders. */
export async function loadUsage(
  service: EnergyUsageService,
  searchParams: SearchParams,
): Promise<LoadedUsage> {
  const params = parseDashboardParams(searchParams);
  if (!params.ok) {
    const state = {
      status: "validation-failure",
      messages: params.error,
    } as const;
    // A bad range still has an account, whose coverage lets it be corrected.
    const account = await loadAccount(service, searchParams);
    return account.status === "success"
      ? {
          state,
          accountId: account.account.id,
          coverage: account.account.coverage,
        }
      : { state };
  }

  let { accountId } = params.value;
  if (accountId === null) {
    const accounts = await service.listAccounts();
    const first = accounts.ok ? accounts.value[0] : undefined;
    if (first === undefined) return { state: { status: "provider-failure" } };
    accountId = first.id;
  }

  const result = await service.getUsage(accountId, params.value.selection);
  const state = toUsageViewState(result);
  const coverage = coverageOf(state);
  return coverage === undefined
    ? { state, accountId }
    : { state, accountId, coverage };
}
