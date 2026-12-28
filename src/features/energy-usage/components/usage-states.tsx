import { ContextLink } from "@/components/navigation/context-link";
import { RetryButton } from "@/components/navigation/retry-button";
import { StateNotice } from "@/components/feedback/state-notice";
import { buttonClass } from "@/components/ui/button";
import type { AccountId } from "@/features/accounts/domain/account";
import type { UsageReport } from "../services/energy-usage-service";
import { formatDateRange } from "../presentation/format";
import type { LoadedState } from "../presentation/load-usage";

export type UnavailableState = Exclude<
  LoadedState,
  { status: "success" | "partial" | "empty" }
>;

function latestHref(pathname: string, accountId?: AccountId): string {
  return accountId === undefined
    ? pathname
    : `${pathname}?account=${accountId}`;
}

/** Every state that has no report to show. */
export function UnavailableNotice({
  state,
  pathname,
  accountId,
}: {
  state: UnavailableState;
  pathname: string;
  accountId?: AccountId;
}) {
  const back = (label: string, href: string) => (
    <ContextLink
      href={href}
      label={label.replace("Show ", "")}
      className={buttonClass}
    >
      {label}
    </ContextLink>
  );

  switch (state.status) {
    case "validation-failure":
      return (
        <StateNotice
          tone="error"
          title="This address cannot be read"
          action={back(
            pathname === "/account"
              ? "Show the default account"
              : "Show the latest 30 days",
            latestHref(pathname, accountId),
          )}
        >
          {state.messages.join(" ")}
        </StateNotice>
      );
    case "not-found":
      return (
        <StateNotice
          tone="error"
          title="Account not found"
          action={back("Show the default account", pathname)}
        >
          No account has the id “{state.accountId}”.
        </StateNotice>
      );
    case "out-of-coverage":
      return (
        <StateNotice
          tone="empty"
          title="No data for these dates"
          action={back(
            "Show the latest 30 days",
            latestHref(pathname, accountId),
          )}
        >
          You asked for {formatDateRange(state.requested)}. Readings are
          available from {formatDateRange(state.coverage)}. Choose dates inside
          that period.
        </StateNotice>
      );
    case "provider-failure":
      return (
        <StateNotice
          tone="error"
          title="Usage data did not load"
          action={<RetryButton />}
        >
          The energy data provider is unavailable. Try again in a few minutes.
        </StateNotice>
      );
  }
}

export function EmptyNotice({
  report,
  pathname,
}: {
  report: UsageReport;
  pathname: string;
}) {
  return (
    <StateNotice
      tone="empty"
      title="No readings for this period"
      action={
        <ContextLink
          href={latestHref(pathname, report.account.id)}
          label="the latest 30 days"
          className={buttonClass}
        >
          Show the latest 30 days
        </ContextLink>
      }
    >
      The meter sent no readings from {formatDateRange(report.range)}, so there
      is no total, cost or peak to show.
    </StateNotice>
  );
}

export function PartialNotice({ report }: { report: UsageReport }) {
  const { availableDays, expectedDays, missingDays } = report.summary;
  return (
    <StateNotice tone="partial" title="Some readings are missing">
      Totals and cost cover {availableDays} of {expectedDays} days.{" "}
      {missingDays === 1 ? "1 day has" : `${missingDays} days have`} no reading
      and {missingDays === 1 ? "is" : "are"} not counted.
    </StateNotice>
  );
}
