import {
  dateRange,
  periodLength,
  type Granularity,
} from "@/lib/dates/date-range";
import type { IsoDate } from "@/lib/dates/iso-date";
import {
  MIN_COVERAGE_PERCENT,
  type UsageComparison,
} from "../domain/calculations/comparison";
import type { SeriesBucket, UsageSeries } from "../domain/calculations/series";
import type { Timeline, UsageDay } from "../domain/calculations/timeline";
import { toKwh } from "../domain/schemas/energy";
import {
  formatDate,
  formatDateRange,
  formatDays,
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
  /** The range cuts this calendar week or month short. Not missing data. */
  shortened: boolean;
  /** What stands behind the value, one line each. */
  details: string[];
};

function bucketDetails(
  bucket: SeriesBucket,
  granularity: Granularity,
  fullDays: number,
): string[] {
  const { expectedDays, availableDays, estimatedDays, missingDays } = bucket;
  if (granularity === "day") {
    if (missingDays > 0) return [QUALITY_LABELS.missing];
    return [QUALITY_LABELS[estimatedDays > 0 ? "estimated" : "measured"]];
  }
  return [
    `Readings on ${availableDays} of ${formatDays(expectedDays)}`,
    estimatedDays > 0 ? `${estimatedDays} estimated` : null,
    missingDays > 0 ? `${missingDays} missing` : null,
    expectedDays < fullDays
      ? `Part ${granularity}: ${expectedDays} of ${fullDays} days`
      : null,
  ].filter((line) => line !== null);
}

export function toChartPoints({
  granularity,
  buckets,
}: UsageSeries): ChartPoint[] {
  return buckets.map((bucket) => {
    const fullDays = periodLength(bucket.from, granularity);
    const shortened = bucket.expectedDays < fullDays;
    const tick =
      granularity === "month"
        ? formatMonthTick(bucket.from)
        : formatDayTick(bucket.from);
    return {
      key: bucket.from,
      tick: shortened ? `${tick}*` : tick,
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
        bucket.availableDays > 0 &&
        bucket.estimatedDays === bucket.availableDays,
      shortened,
      details: bucketDetails(bucket, granularity, fullDays),
    };
  });
}

export type CoverageDay = {
  date: IsoDate;
  quality: DayQuality;
  /** Written on the server, so the browser never formats it differently. */
  label: string;
};

export type CoverageGroup = { key: IsoDate; days: CoverageDay[] };

/** The timeline's days, grouped under the chart bar that sums them. */
export function toCoverageGroups(
  { buckets }: UsageSeries,
  days: Timeline,
): CoverageGroup[] {
  return buckets.map(({ from, to }) => ({
    key: from,
    days: days
      .filter((day) => from <= day.date && day.date <= to)
      .map(({ date, quality }) => ({
        date,
        quality,
        label: `${formatDate(date)}: ${QUALITY_LABELS[quality]}`,
      })),
  }));
}

/** Runs of neighbouring days with one quality, written as date ranges. */
export function qualitySpans(days: Timeline, quality: DayQuality): string[] {
  const spans: { from: IsoDate; to: IsoDate }[] = [];
  let open = false;
  for (const day of days) {
    const last = spans.at(-1);
    if (day.quality !== quality) open = false;
    else if (open && last !== undefined) last.to = day.date;
    else {
      spans.push({ from: day.date, to: day.date });
      open = true;
    }
  }
  return spans.map((span) => formatDateRange(dateRange(span.from, span.to)));
}

export function lastReadingDate(days: Timeline): IsoDate | null {
  return days.findLast((day) => day.quality !== "missing")?.date ?? null;
}

export function newestFirst(days: Timeline, limit = days.length): UsageDay[] {
  return days.slice(-limit).reverse();
}

/** A day with its date already written out, ready for a table. */
export type LabelledDay = UsageDay & { label: string };

export function labelDays(
  days: readonly UsageDay[],
  format: (date: IsoDate) => string = formatDate,
): LabelledDay[] {
  return days.map((day) => ({ ...day, label: format(day.date) }));
}

const RULE = `Both periods need readings on at least ${MIN_COVERAGE_PERCENT}% of days.`;

const UNAVAILABLE_REASONS = {
  "previous-period-outside-coverage":
    "No earlier period of the same length to compare with.",
  "insufficient-current-data": `Too many days without readings to compare with an earlier period. ${RULE}`,
  "insufficient-previous-data": `The period before has too many days without readings to compare. ${RULE}`,
} satisfies Record<
  Extract<UsageComparison, { kind: "unavailable" }>["reason"],
  string
>;

const percent = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

export type ChangeDirection = "higher" | "lower" | "unchanged";

/** Null when there is no percentage to show. */
export function comparisonDirection(
  comparison: UsageComparison,
): ChangeDirection | null {
  if (comparison.kind !== "comparable") return null;
  if (percent.format(Math.abs(comparison.percentageChange)) === "0") {
    return "unchanged";
  }
  return comparison.percentageChange > 0 ? "higher" : "lower";
}

export function describeComparison(comparison: UsageComparison): string {
  switch (comparison.kind) {
    case "unavailable":
      return UNAVAILABLE_REASONS[comparison.reason];
    case "zero-baseline":
      return `No consumption was recorded from ${formatDateRange(comparison.previousRange)}.`;
    case "comparable": {
      const against = formatDateRange(comparison.previousRange);
      const direction = comparisonDirection(comparison);
      if (direction === "unchanged") {
        return `Daily average unchanged from ${against}.`;
      }
      const change = percent.format(Math.abs(comparison.percentageChange));
      return `Daily average ${change}% ${direction} than ${against}.`;
    }
  }
}
