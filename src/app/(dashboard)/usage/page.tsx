import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PendingRegion } from "@/components/navigation/pending-region";
import { DateRangeFilter } from "@/features/energy-usage/components/filters/date-range-filter";
import type { DateRange } from "@/lib/dates/date-range";
import { UsageHistory } from "@/features/energy-usage/components/history/usage-history";
import { UsageHistorySkeleton } from "@/features/energy-usage/components/history/usage-history-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { formatDateRange } from "@/features/energy-usage/presentation/format";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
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
        <UsageHistory
          report={state.report}
          filter={filter(state.report.range)}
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
              pathname="/usage"
              {...(accountId === undefined ? {} : { accountId })}
            />
          </PendingRegion>
        </>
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
