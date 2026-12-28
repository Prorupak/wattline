import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { dashboardHref, toQuery } from "@/features/accounts/dashboard-params";
import { Overview } from "@/features/energy-usage/components/overview/overview";
import { OverviewSkeleton } from "@/features/energy-usage/components/overview/overview-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import { energyUsageService } from "@/server/composition";

export const metadata: Metadata = { title: "Overview" };

async function Content({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  // Calendar arithmetic reads the clock internally, so this runs per request.
  await connection();
  const { state, accountId } = await loadUsage(energyUsageService, params);

  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return (
        <Overview
          report={state.report}
          historyHref={dashboardHref("/usage", toQuery(params))}
        />
      );
    case "validation-failure":
    case "not-found":
    case "out-of-coverage":
    case "provider-failure":
      return (
        <UnavailableNotice
          state={state}
          pathname="/"
          {...(accountId === undefined ? {} : { accountId })}
        />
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
