import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import {
  formatDate,
  formatDays,
  formatUnitRate,
} from "@/features/energy-usage/presentation/format";
import { countDays } from "@/lib/dates/date-range";
import type { Account } from "../domain/account";

const TYPE_NAMES = {
  residential: "Residential",
  commercial: "Commercial",
} satisfies Record<Account["type"], string>;

function Details({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="text-body">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap justify-between gap-x-4 border-t border-divider py-2.5 first:border-0 first:pt-0"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 font-medium break-words tabular-nums">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function AccountDetails({ account }: { account: Account }) {
  const { coverage, meter, tariff } = account;
  return (
    <>
      <PageHeader title="Account information" context={account.displayName}>
        <p>Fictional demonstration data</p>
      </PageHeader>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Account">
          <Details
            rows={[
              ["Name", account.displayName],
              ["Reference", account.reference],
              ["Type", TYPE_NAMES[account.type]],
            ]}
          />
        </Panel>
        <Panel title="Meter">
          <Details
            rows={[
              ["Serial number", meter.serialNumber],
              ["Meter identifier", meter.id],
              ["Timezone", account.timezone],
            ]}
          />
        </Panel>
        <Panel title="Tariff">
          <Details
            rows={[
              ["Tariff", tariff.name],
              ["Unit rate", formatUnitRate(tariff, account.currency)],
              ["Currency", account.currency],
            ]}
          />
          <p className="mt-3 text-caption text-muted-foreground">
            Estimated cost is the period’s total consumption multiplied by this
            rate. It is not a bill: taxes, standing charges and time-of-use
            rates are left out.
          </p>
        </Panel>
        <Panel title="Data coverage">
          <Details
            rows={[
              ["Earliest date", formatDate(coverage.from)],
              ["Latest date", formatDate(coverage.to)],
              ["Period", formatDays(countDays(coverage))],
            ]}
          />
          <p className="mt-3 text-caption text-muted-foreground">
            Some days inside this period may have no reading.
          </p>
        </Panel>
      </div>
    </>
  );
}
