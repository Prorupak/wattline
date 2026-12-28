import type { Granularity } from "@/lib/dates/date-range";
import type { IsoDate } from "@/lib/dates/iso-date";
import type { UsageComparison } from "../domain/calculations/comparison";
import type { SeriesBucket, UsageSeries } from "../domain/calculations/series";
import type { Timeline, UsageDay } from "../domain/calculations/timeline";
import { toKwh } from "../domain/schemas/energy";
import {
  formatDateRange,
  formatDayTick,
  formatKwh,
  formatMonthTick,
  formatWeekday,
} from "./format";

export type DayQuality = UsageDay["quality"];

export const QUALITY_LABELS = {
  measured: "Measured",
  estimated: "Estimated",
  missing: "No reading",
} satisfies Record<DayQuality, string>;

export const SERIES_TITLES = {
  day: "Daily consumption",
  week: "Weekly consumption",
  month: "Monthly consumption",
} satisfies Record<Granularity, string>;

/** Plain data only, so it can cross into the chart's client component. */
export type ChartPoint = {
  key: IsoDate;
  tick: string;
  title: string;
  /** Null when there is no data. Zero means that zero was recorded. */
  kwh: number | null;
  value: string;
  /** Every reading behind the value is estimated. */
  estimated: boolean;
  note: string | null;
};

function bucketNote(bucket: SeriesBucket): string | null {
  if (bucket.expectedDays === 1) {
    return bucket.estimatedDays > 0 ? QUALITY_LABELS.estimated : null;
  }
  const notes = [
    bucket.missingDays > 0
      ? `${bucket.availableDays} of ${bucket.expectedDays} days have readings`
      : null,
    bucket.estimatedDays > 0 ? `${bucket.estimatedDays} estimated` : null,
  ].filter((note) => note !== null);
  return notes.length > 0 ? notes.join(", ") : null;
}

export function toChartPoints({
  granularity,
  buckets,
}: UsageSeries): ChartPoint[] {
  return buckets.map((bucket) => ({
    key: bucket.from,
    tick:
      granularity === "month"
        ? formatMonthTick(bucket.from)
        : formatDayTick(bucket.from),
    title:
      granularity === "day"
        ? formatWeekday(bucket.from)
        : formatDateRange(bucket),
    kwh: bucket.totalWh === null ? null : toKwh(bucket.totalWh),
    value:
      bucket.totalWh === null
        ? QUALITY_LABELS.missing
        : formatKwh(bucket.totalWh),
    estimated:
      bucket.availableDays > 0 && bucket.estimatedDays === bucket.availableDays,
    note: bucketNote(bucket),
  }));
}

/** The timeline's days, grouped under the chart bar that sums them. */
export function toCoverageGroups(
  { buckets }: UsageSeries,
  days: Timeline,
): { key: IsoDate; days: Timeline }[] {
  return buckets.map(({ from, to }) => ({
    key: from,
    days: days.filter((day) => from <= day.date && day.date <= to),
  }));
}

export function lastReadingDate(days: Timeline): IsoDate | null {
  return days.findLast((day) => day.quality !== "missing")?.date ?? null;
}

export function newestFirst(days: Timeline, limit = days.length): UsageDay[] {
  return days.slice(-limit).reverse();
}

const UNAVAILABLE_REASONS = {
  "previous-period-outside-coverage":
    "No earlier period of the same length to compare with.",
  "insufficient-current-data":
    "Too many days without readings to compare with an earlier period.",
  "insufficient-previous-data":
    "The period before has too many days without readings to compare.",
} satisfies Record<
  Extract<UsageComparison, { kind: "unavailable" }>["reason"],
  string
>;

const percent = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

export function describeComparison(comparison: UsageComparison): string {
  switch (comparison.kind) {
    case "unavailable":
      return UNAVAILABLE_REASONS[comparison.reason];
    case "zero-baseline":
      return `No consumption was recorded from ${formatDateRange(comparison.previousRange)}.`;
    case "comparable": {
      const change = percent.format(Math.abs(comparison.percentageChange));
      const against = formatDateRange(comparison.previousRange);
      if (change === "0") return `Daily average unchanged from ${against}.`;
      const direction = comparison.percentageChange > 0 ? "higher" : "lower";
      return `Daily average ${change}% ${direction} than ${against}.`;
    }
  }
}
