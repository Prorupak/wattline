import type { ReactNode } from "react";
import { PendingRegion } from "@/components/navigation/pending-region";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Panel } from "@/components/ui/panel";
import type { UsageReport } from "../../services/energy-usage-service";
import {
  formatDate,
  formatDateRange,
  formatWeekday,
} from "../../presentation/format";
import {
  labelDays,
  lastReadingDate,
  newestFirst,
  SERIES_TITLES,
  toChartPoints,
  toCoverageGroups,
} from "../../presentation/view-model";
import { CoverageStrip } from "../charts/coverage-strip";
import { UsageChart } from "../charts/usage-chart";
import { ReadingsTable } from "../history/readings-table";
import { DataQuality } from "../summary/data-quality";
import { KeyFigures } from "../summary/key-figures";
import { EmptyNotice, PartialNotice } from "../usage-states";

const RECENT_DAYS = 7;

export function Overview({
  report,
  historyHref,
  filter,
}: {
  report: UsageReport;
  historyHref: string;
  filter?: ReactNode;
}) {
  const { account, range, summary, series, days } = report;
  const lastReading = lastReadingDate(days);
  const { usage } = summary;
  const points = toChartPoints(series);
  const title = SERIES_TITLES[series.granularity];

  return (
    <>
      <PageHeader title="Overview" context={account.displayName}>
        <p>{formatDateRange(range)}</p>
        {lastReading === null ? null : (
          <p>Last reading {formatDate(lastReading)}</p>
        )}
      </PageHeader>

      {filter}

      <PendingRegion>
        {usage.kind === "no-data" ? (
          <div className="grid gap-6">
            <EmptyNotice report={report} pathname="/" />
            <DataQuality summary={summary} days={days} />
          </div>
        ) : (
          <div className="grid gap-8">
            {summary.missingDays > 0 ? <PartialNotice report={report} /> : null}
            <KeyFigures report={report} usage={usage} />
            <Panel
              title={title}
              action={
                <span className="text-caption text-muted-foreground">
                  kWh, one bar per {series.granularity}
                </span>
              }
            >
              <UsageChart
                points={points}
                label={`${title} in kWh, ${formatDateRange(range)}. The usage history table lists every day.`}
              />
              <CoverageStrip groups={toCoverageGroups(series, days)} />
              {points.some((point) => point.shortened) ? (
                <p className="mt-3 text-caption text-muted-foreground">
                  * Part {series.granularity}: the bar adds up only the days
                  inside the selected range.
                </p>
              ) : null}
            </Panel>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Panel
                title="Recent days"
                action={
                  <Link
                    href={historyHref}
                    className="inline-flex items-center gap-1 py-1 text-body font-medium text-primary hover:underline"
                  >
                    All usage history
                    <ArrowRightIcon aria-hidden className="size-4" />
                  </Link>
                }
              >
                <ReadingsTable
                  days={labelDays(
                    newestFirst(days, RECENT_DAYS),
                    formatWeekday,
                  )}
                  caption="Readings for the last days of the period"
                />
              </Panel>
              <DataQuality summary={summary} days={days} />
            </div>
          </div>
        )}
      </PendingRegion>
    </>
  );
}
