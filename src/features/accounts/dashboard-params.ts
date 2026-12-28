import {
  parseRange,
  type RangeInputProblem,
  type RangeSelection,
} from "@/lib/dates/range-selection";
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

const RANGE_MESSAGES = {
  incomplete: "The address needs both a from and a to date.",
  invalid: "Dates must be real calendar dates written as YYYY-MM-DD.",
  reversed: "The end date must not be before the start date.",
} satisfies Record<RangeInputProblem, string>;

/** A repeated parameter arrives as a list, which is never a date. */
function asText(value: string | string[] | undefined): string {
  if (value === undefined) return "";
  return typeof value === "string" ? value : value.join(",");
}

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
    const parsed = parseRange({ from: asText(from), to: asText(to) });
    if (parsed.ok) selection = { kind: "custom", range: parsed.value };
    else messages.push(RANGE_MESSAGES[parsed.error]);
  }

  return messages.length > 0 ? err(messages) : ok({ accountId, selection });
}

export type ContextChanges = Partial<
  Record<(typeof CONTEXT_PARAMS)[number], string>
>;

export function dashboardHref(
  pathname: string,
  current: Pick<URLSearchParams, "get">,
  changes: ContextChanges = {},
): string {
  const next = new URLSearchParams();
  for (const name of CONTEXT_PARAMS) {
    const value = changes[name] ?? current.get(name);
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
