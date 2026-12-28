import {
  parseDashboardParams,
  type SearchParams,
} from "@/features/accounts/dashboard-params";
import type { AccountId } from "@/features/accounts/domain/account";
import type { EnergyUsageService } from "../services/energy-usage-service";
import {
  toUsageViewState,
  type UsageViewState,
} from "../services/usage-view-state";

/** A server load never ends in `loading`. That state is the page's fallback. */
export type LoadedState = Exclude<UsageViewState, { status: "loading" }>;

export type LoadedUsage = { state: LoadedState; accountId?: AccountId };

/** Turns a page's query string into the state the page renders. */
export async function loadUsage(
  service: EnergyUsageService,
  searchParams: SearchParams,
): Promise<LoadedUsage> {
  const params = parseDashboardParams(searchParams);
  if (!params.ok) {
    return { state: { status: "validation-failure", messages: params.error } };
  }

  let { accountId } = params.value;
  if (accountId === null) {
    const accounts = await service.listAccounts();
    const first = accounts.ok ? accounts.value[0] : undefined;
    if (first === undefined) return { state: { status: "provider-failure" } };
    accountId = first.id;
  }

  const result = await service.getUsage(accountId, params.value.selection);
  return { state: toUsageViewState(result), accountId };
}
