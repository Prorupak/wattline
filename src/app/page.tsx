import { connection } from "next/server";
import { Suspense } from "react";
import type { Account } from "@/features/accounts/domain/account";
import { toKwh } from "@/features/energy-usage/domain/schemas/energy";
import {
  toUsageViewState,
  type ResolvedUsageViewState,
} from "@/features/energy-usage/services/usage-view-state";
import { formatMoney } from "@/lib/currency/money";
import { energyUsageService } from "@/server/composition";

const kwhFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

function describe(state: ResolvedUsageViewState): string {
  switch (state.status) {
    case "success":
    case "partial":
    case "empty": {
      const { usage, availableDays, expectedDays } = state.report.summary;
      const days = `${availableDays} of ${expectedDays} days have data`;
      if (usage.kind === "no-data") return days;
      const total = kwhFormat.format(toKwh(usage.totalWh));
      return `${total} kWh, estimated cost ${formatMoney(usage.estimatedCost)}, ${days}`;
    }
    case "not-found":
      return "Account not found";
    case "out-of-coverage":
      return "The range is outside the available data";
    case "provider-failure":
      return "The data provider failed";
  }
}

async function AccountCheck({ account }: { account: Account }) {
  const state = toUsageViewState(
    await energyUsageService.getUsage(account.id, { kind: "preset", days: 30 }),
  );
  return (
    <li className="rounded-lg border border-border bg-card p-4 text-card-foreground">
      <h2 className="font-medium">{account.displayName}</h2>
      <p className="text-sm text-muted-foreground">
        Last 30 days, {state.status}
      </p>
      <p className="mt-2">{describe(state)}</p>
    </li>
  );
}

async function DataCheck() {
  await connection();
  const accounts = await energyUsageService.listAccounts();
  if (!accounts.ok) {
    return <p className="text-destructive">The data provider failed.</p>;
  }
  return (
    <ul className="grid gap-4">
      {accounts.value.map((account) => (
        <AccountCheck key={account.id} account={account} />
      ))}
    </ul>
  );
}

export default function FoundationPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-2xl font-semibold">Wattline foundation check</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        This screen verifies the data foundation. It is not the product. All
        accounts and readings are fictional. Costs are estimates, not invoices,
        and exclude taxes and standing charges.
      </p>
      <Suspense fallback={<p>Loading demo data…</p>}>
        <DataCheck />
      </Suspense>
    </main>
  );
}
