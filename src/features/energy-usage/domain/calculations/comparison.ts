import type { DateRange } from "@/lib/dates/date-range";
import type { WattHours } from "../schemas/energy";
import {
  availableDays,
  totalConsumption,
  type AvailableDay,
  type Timeline,
} from "./timeline";

export type UsageComparison =
  | {
      kind: "comparable";
      previousRange: DateRange;
      previousTotalWh: WattHours;
      /** Change in daily average, so gaps do not skew it. 25 means 25% higher. */
      percentageChange: number;
    }
  | { kind: "zero-baseline"; previousRange: DateRange }
  | {
      kind: "unavailable";
      reason:
        | "previous-period-outside-coverage"
        | "insufficient-current-data"
        | "insufficient-previous-data";
    };

export type PreviousPeriod = { range: DateRange; timeline: Timeline };

const MIN_COVERAGE_PERCENT = 90;

function hasEnoughData(timeline: Timeline, days: AvailableDay[]): boolean {
  return days.length * 100 >= timeline.length * MIN_COVERAGE_PERCENT;
}

/** `previous` is null when the account's data does not reach back that far. */
export function comparePeriods(
  current: Timeline,
  previous: PreviousPeriod | null,
): UsageComparison {
  if (previous === null) {
    return { kind: "unavailable", reason: "previous-period-outside-coverage" };
  }
  const currentDays = availableDays(current);
  if (!hasEnoughData(current, currentDays)) {
    return { kind: "unavailable", reason: "insufficient-current-data" };
  }
  const previousDays = availableDays(previous.timeline);
  if (!hasEnoughData(previous.timeline, previousDays)) {
    return { kind: "unavailable", reason: "insufficient-previous-data" };
  }

  const previousTotalWh = totalConsumption(previousDays);
  if (previousTotalWh === 0) {
    return { kind: "zero-baseline", previousRange: previous.range };
  }
  const currentAverage = totalConsumption(currentDays) / currentDays.length;
  const previousAverage = previousTotalWh / previousDays.length;
  return {
    kind: "comparable",
    previousRange: previous.range,
    previousTotalWh,
    percentageChange:
      ((currentAverage - previousAverage) / previousAverage) * 100,
  };
}
