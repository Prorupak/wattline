import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AnalyticsFrame } from "@/features/energy-usage/components/analytics-frame";
import type { DateRange } from "@/lib/dates/date-range";
import { UsageHistory } from "@/features/energy-usage/components/history/usage-history";
import { UsageHistorySkeleton } from "@/features/energy-usage/components/history/usage-history-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import type { UsageReport } from "@/features/energy-usage/services/energy-usage-service";
import { energyUsageService } from "@/server/composition";

export const metadata: Metadata = { title: "Usage history" };

async function Content({
  searchParams,
}: Pick<PageProps<"/usage">, "searchParams">) {
  const params = await searchParams;
  // Calendar arithmetic reads the clock internally, so this runs per request.
  await connection();
  const { state, accountId, coverage } = await loadUsage(
    energyUsageService,
    params,
  );
  const frame = (
    children: ReactNode,
    range: DateRange | null,
    report?: UsageReport,
  ) => (
    <AnalyticsFrame
      title="Usage history"
      report={report}
      coverage={coverage}
      range={range}
    >
      {children}
    </AnalyticsFrame>
  );

  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return frame(
        <UsageHistory report={state.report} />,
        state.report.range,
        state.report,
      );
    case "validation-failure":
    case "not-found":
    case "out-of-coverage":
    case "provider-failure":
      return frame(
        <UnavailableNotice
          state={state}
          pathname="/usage"
          {...(accountId === undefined ? {} : { accountId })}
        />,
        state.status === "out-of-coverage" ? state.requested : null,
      );
  }
}

export default function UsagePage({ searchParams }: PageProps<"/usage">) {
  return (
    <Suspense fallback={<UsageHistorySkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
