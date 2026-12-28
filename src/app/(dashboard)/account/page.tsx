import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PendingRegion } from "@/components/navigation/pending-region";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AccountDetails } from "@/features/accounts/components/account-details";
import { AccountSkeleton } from "@/features/accounts/components/account-skeleton";
import { loadAccount } from "@/features/accounts/load-account";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { energyUsageService } from "@/server/composition";

export const metadata: Metadata = { title: "Account information" };

async function Content({
  searchParams,
}: Pick<PageProps<"/account">, "searchParams">) {
  const params = await searchParams;
  // Calendar arithmetic reads the clock internally, so this runs per request.
  await connection();
  const state = await loadAccount(energyUsageService, params);

  return (
    <PendingRegion>
      {state.status === "success" ? (
        <AccountDetails account={state.account} />
      ) : (
        <>
          <PageHeader title="Account information" />
          <UnavailableNotice state={state} pathname="/account" />
        </>
      )}
    </PendingRegion>
  );
}

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <>
      <Suspense fallback={<AccountSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
      {/* The sidebar holds the theme control from lg. Below that it lives here. */}
      <div className="mt-8 max-w-sm lg:hidden">
        <ThemeToggle />
      </div>
    </>
  );
}
