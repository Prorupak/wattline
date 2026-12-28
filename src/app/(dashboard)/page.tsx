import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PendingRegion } from "@/components/navigation/pending-region";
import { DateRangeFilter } from "@/features/energy-usage/components/filters/date-range-filter";
import type { DateRange } from "@/lib/dates/date-range";
import { dashboardHref, toQuery } from "@/features/accounts/dashboard-params";
import { Overview } from "@/features/energy-usage/components/overview/overview";
import { OverviewSkeleton } from "@/features/energy-usage/components/overview/overview-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { formatDateRange } from "@/features/energy-usage/presentation/format";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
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
  const filter = (range: DateRange | null) =>
    coverage === undefined ? null : (
      <DateRangeFilter
        coverage={coverage}
        range={range}
        rangeLabel={range === null ? null : formatDateRange(range)}
      />
    );

  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return (
        <Overview
          report={state.report}
          filter={filter(state.report.range)}
          historyHref={dashboardHref("/usage", toQuery(params))}
        />
      );
    case "validation-failure":
    case "not-found":
    case "out-of-coverage":
    case "provider-failure":
      return (
        <>
          {filter(state.status === "out-of-coverage" ? state.requested : null)}
          <PendingRegion>
            <UnavailableNotice
              state={state}
              pathname="/"
              {...(accountId === undefined ? {} : { accountId })}
            />
          </PendingRegion>
        </>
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
