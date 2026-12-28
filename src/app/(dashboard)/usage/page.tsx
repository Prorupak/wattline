import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { UsageHistory } from "@/features/energy-usage/components/history/usage-history";
import { UsageHistorySkeleton } from "@/features/energy-usage/components/history/usage-history-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import { energyUsageService } from "@/server/composition";

export const metadata: Metadata = { title: "Usage history" };

async function Content({
  searchParams,
}: Pick<PageProps<"/usage">, "searchParams">) {
  const params = await searchParams;
  // Calendar arithmetic reads the clock internally, so this runs per request.
  await connection();
  const { state, accountId } = await loadUsage(energyUsageService, params);

  switch (state.status) {
    case "success":
    case "partial":
    case "empty":
      return <UsageHistory report={state.report} />;
    case "validation-failure":
    case "not-found":
    case "out-of-coverage":
    case "provider-failure":
      return (
        <UnavailableNotice
          state={state}
          pathname="/usage"
          {...(accountId === undefined ? {} : { accountId })}
        />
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
