import type { ReactNode } from "react";
import { PendingRegion } from "@/components/navigation/pending-region";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import type { UsageReport } from "../../services/energy-usage-service";
import {
  formatDateRange,
  formatDays,
  formatKwh,
} from "../../presentation/format";
import { newestFirst } from "../../presentation/view-model";
import { EmptyNotice, PartialNotice } from "../usage-states";
import { ReadingsTable } from "./readings-table";

export function UsageHistory({
  report,
  filter,
}: {
  report: UsageReport;
  filter?: ReactNode;
}) {
  const { account, range, summary, days } = report;
  const { usage, availableDays, estimatedDays, missingDays } = summary;

  return (
    <>
      <PageHeader title="Usage history" context={account.displayName}>
        <p>{formatDateRange(range)}</p>
      </PageHeader>

      {filter}

      <PendingRegion>
        {usage.kind === "no-data" ? (
          <EmptyNotice report={report} pathname="/usage" />
        ) : (
          <div className="grid gap-6">
            {missingDays > 0 ? <PartialNotice report={report} /> : null}
            <Panel title="Daily readings">
              <p className="mb-4 text-body text-secondary-foreground">
                {formatDays(days.length)}: {availableDays - estimatedDays}{" "}
                measured, {estimatedDays} estimated, {missingDays} without a
                reading. Total {formatKwh(usage.totalWh)}.
              </p>
              <ReadingsTable
                days={newestFirst(days)}
                caption={`Daily readings from ${formatDateRange(range)}, newest first`}
              />
            </Panel>
          </div>
        )}
      </PendingRegion>
    </>
  );
}
