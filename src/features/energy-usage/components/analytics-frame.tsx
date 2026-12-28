import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PendingRegion } from "@/components/navigation/pending-region";
import type { DateRange } from "@/lib/dates/date-range";
import { formatDate, formatDateRange } from "../presentation/format";
import { lastReadingDate } from "../presentation/view-model";
import type { UsageReport } from "../services/energy-usage-service";
import { DateRangeFilter } from "./filters/date-range-filter";

/**
 * The header, date filter and results of a page that shows usage. Every state
 * renders through it, so the filter keeps its place, and keyboard focus, when
 * one state replaces another.
 */
export function AnalyticsFrame({
  title,
  report,
  coverage,
  range,
  showLastReading = false,
  children,
}: {
  title: string;
  report?: UsageReport | undefined;
  /** Absent when no account can be read, and then there is nothing to filter. */
  coverage: DateRange | undefined;
  /** The range the results are about, if the address gives one. */
  range: DateRange | null;
  showLastReading?: boolean;
  children: ReactNode;
}) {
  const lastReading =
    showLastReading && report !== undefined
      ? lastReadingDate(report.days)
      : null;
  return (
    <>
      <PageHeader title={title} context={report?.account.displayName}>
        {report === undefined ? undefined : (
          <>
            <p>{formatDateRange(report.range)}</p>
            {lastReading === null ? null : (
              <p>Last reading {formatDate(lastReading)}</p>
            )}
          </>
        )}
      </PageHeader>
      {coverage === undefined ? null : (
        <DateRangeFilter
          coverage={coverage}
          range={range}
          rangeLabel={range === null ? null : formatDateRange(range)}
        />
      )}
      <PendingRegion>{children}</PendingRegion>
    </>
  );
}
