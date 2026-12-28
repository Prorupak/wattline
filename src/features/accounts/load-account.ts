import type { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { parseDashboardParams, type SearchParams } from "./dashboard-params";
import type { Account, AccountId } from "./domain/account";

export type AccountState =
  | { status: "success"; account: Account }
  | { status: "not-found"; accountId: AccountId }
  | { status: "provider-failure" }
  | { status: "validation-failure"; messages: readonly string[] };

export async function loadAccount(
  service: EnergyUsageService,
  { account }: SearchParams,
): Promise<AccountState> {
  // The date range has no meaning here, so only the account is read.
  const params = parseDashboardParams({ account });
  if (!params.ok) {
    return { status: "validation-failure", messages: params.error };
  }

  const { accountId } = params.value;
  if (accountId === null) {
    const accounts = await service.listAccounts();
    const first = accounts.ok ? accounts.value[0] : undefined;
    return first === undefined
      ? { status: "provider-failure" }
      : { status: "success", account: first };
  }

  const found = await service.getAccount(accountId);
  if (found.ok) return { status: "success", account: found.value };
  return found.error.kind === "account-not-found"
    ? { status: "not-found", accountId }
    : { status: "provider-failure" };
}
