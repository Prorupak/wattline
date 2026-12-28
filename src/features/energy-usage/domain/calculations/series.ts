import {
  countDays,
  includesDate,
  splitRange,
  type DateRange,
  type Granularity,
} from "@/lib/dates/date-range";
import type { WattHours } from "../schemas/energy";
import {
  availableDays,
  countDaysByQuality,
  totalConsumption,
  type DayCounts,
  type Timeline,
} from "./timeline";

export type SeriesBucket = DateRange &
  DayCounts & {
    /** Null when the bucket has no data. Zero means that zero was recorded. */
    totalWh: WattHours | null;
  };

export type UsageSeries = {
  granularity: Granularity;
  buckets: SeriesBucket[];
};

const MAX_DAILY_DAYS = 31;
const MAX_WEEKLY_DAYS = 120;

export function granularityFor(range: DateRange): Granularity {
  const days = countDays(range);
  if (days <= MAX_DAILY_DAYS) return "day";
  if (days <= MAX_WEEKLY_DAYS) return "week";
  return "month";
}

export function buildSeries(range: DateRange, timeline: Timeline): UsageSeries {
  const granularity = granularityFor(range);
  const buckets = splitRange(range, granularity).map((bucketRange) => {
    const days = timeline.filter((day) => includesDate(bucketRange, day.date));
    const available = availableDays(days);
    return {
      ...bucketRange,
      ...countDaysByQuality(days),
      totalWh: available.length === 0 ? null : totalConsumption(available),
    };
  });
  return { granularity, buckets };
}
