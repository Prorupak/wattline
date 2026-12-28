import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardNavigationProvider } from "@/components/navigation/dashboard-navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountSelector } from "@/features/accounts/components/account-selector";
import { HistoryPreferencesProvider } from "@/features/energy-usage/components/history/history-preferences";
import { energyUsageService } from "@/server/composition";

async function Accounts({ showLabel = false }: { showLabel?: boolean }) {
  await connection();
  const accounts = await energyUsageService.listAccounts();
  if (!accounts.ok) {
    return (
      <p className="text-caption text-destructive">Accounts are unavailable.</p>
    );
  }
  return (
    <AccountSelector
      showLabel={showLabel}
      accounts={accounts.value.map(({ id, displayName, type }) => ({
        id,
        name: displayName,
        type,
      }))}
    />
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  const fallback = <Skeleton className="h-11 w-full" />;
  return (
    <DashboardNavigationProvider>
      <HistoryPreferencesProvider>
        <AppShell
          sidebarAccounts={
            <Suspense fallback={fallback}>
              <Accounts showLabel />
            </Suspense>
          }
          topBarAccounts={
            <Suspense fallback={fallback}>
              <Accounts />
            </Suspense>
          }
        >
          {children}
        </AppShell>
      </HistoryPreferencesProvider>
    </DashboardNavigationProvider>
  );
}
