import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AnalyticsFrame } from "@/features/energy-usage/components/analytics-frame";
import type { DateRange } from "@/lib/dates/date-range";
import { dashboardHref, toQuery } from "@/features/accounts/dashboard-params";
import { Overview } from "@/features/energy-usage/components/overview/overview";
import { OverviewSkeleton } from "@/features/energy-usage/components/overview/overview-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import type { UsageReport } from "@/features/energy-usage/services/energy-usage-service";
import { energyUsageService } from "@/server/composition";

export const metadata: Metadata = { title: "Overview" };

async function Content({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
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
      title="Overview"
      report={report}
      coverage={coverage}
      range={range}
      showLastReading
    >
      {children}
    </AnalyticsFrame>
  );

  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return frame(
        <Overview
          report={state.report}
          historyHref={dashboardHref("/usage", toQuery(params))}
        />,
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
          pathname="/"
          {...(accountId === undefined ? {} : { accountId })}
        />,
        state.status === "out-of-coverage" ? state.requested : null,
      );
  }
}

export default function OverviewPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
