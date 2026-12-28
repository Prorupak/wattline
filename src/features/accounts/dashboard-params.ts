import { dateRangeSchema } from "@/lib/dates/date-range";
import type { RangeSelection } from "@/lib/dates/range-selection";
import { err, ok, type Result } from "@/lib/result";
import { accountIdSchema, type AccountId } from "./domain/account";

export type SearchParams = Record<string, string | string[] | undefined>;

export type DashboardParams = {
  /** Null means the default account. */
  accountId: AccountId | null;
  selection: RangeSelection;
};

const DEFAULT_SELECTION: RangeSelection = { kind: "preset", days: 30 };

/** The parameters that survive navigation between dashboard pages. */
const CONTEXT_PARAMS = ["account", "from", "to"] as const;

export function parseDashboardParams({
  account,
  from,
  to,
}: SearchParams): Result<DashboardParams, string[]> {
  const messages: string[] = [];

  let accountId: AccountId | null = null;
  if (account !== undefined) {
    const parsed = accountIdSchema.safeParse(account);
    if (parsed.success) accountId = parsed.data;
    else messages.push("The account in the address is not a valid account id.");
  }

  let selection = DEFAULT_SELECTION;
  if (from !== undefined || to !== undefined) {
    const parsed = dateRangeSchema.safeParse({ from, to });
    if (parsed.success) selection = { kind: "custom", range: parsed.data };
    else {
      messages.push(
        "The date range needs a from and a to date written as YYYY-MM-DD, in that order.",
      );
    }
  }

  return messages.length > 0 ? err(messages) : ok({ accountId, selection });
}

export function dashboardHref(
  pathname: string,
  current: Pick<URLSearchParams, "get">,
  changes: { account?: string } = {},
): string {
  const next = new URLSearchParams();
  for (const name of CONTEXT_PARAMS) {
    const value =
      name === "account"
        ? (changes.account ?? current.get(name))
        : current.get(name);
    if (value !== null) next.set(name, value);
  }
  const query = next.toString();
  return query === "" ? pathname : `${pathname}?${query}`;
}

export function toQuery(params: SearchParams): URLSearchParams {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(name, value);
  }
  return query;
}
