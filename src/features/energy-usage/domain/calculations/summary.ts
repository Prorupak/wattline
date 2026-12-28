import type { Account } from "@/features/accounts/domain/account";
import type { Money } from "@/lib/currency/money";
import type { IsoDate } from "@/lib/dates/iso-date";
import { wattHours, type WattHours } from "../schemas/energy";
import {
  comparePeriods,
  type PreviousPeriod,
  type UsageComparison,
} from "./comparison";
import { estimateCost } from "./cost";
import {
  availableDays,
  countDaysByQuality,
  totalConsumption,
  type AvailableDay,
  type DayCounts,
  type Timeline,
} from "./timeline";

export type PeriodUsage =
  | { kind: "no-data" }
  | {
      kind: "available";
      totalWh: WattHours;
      /** Per day with data, rounded to the nearest watt-hour. */
      averageDailyWh: WattHours;
      peak: { date: IsoDate; consumptionWh: WattHours };
      estimatedCost: Money;
    };

export type UsageSummary = DayCounts & {
  /** Share of days with data, from 0 to 100. Not rounded. */
  coveragePercent: number;
  usage: PeriodUsage;
  comparison: UsageComparison;
};

/** The earliest date wins a tie. */
function findPeakDay(days: readonly AvailableDay[]): AvailableDay | undefined {
  return days.reduce<AvailableDay | undefined>(
    (peak, day) =>
      peak === undefined || day.consumptionWh > peak.consumptionWh ? day : peak,
    undefined,
  );
}

function summarizeUsage(
  days: readonly AvailableDay[],
  { tariff, currency }: Pick<Account, "tariff" | "currency">,
): PeriodUsage {
  const peak = findPeakDay(days);
  if (peak === undefined) return { kind: "no-data" };

  const totalWh = totalConsumption(days);
  return {
    kind: "available",
    totalWh,
    averageDailyWh: wattHours(Math.round(totalWh / days.length)),
    peak: { date: peak.date, consumptionWh: peak.consumptionWh },
    estimatedCost: estimateCost(totalWh, tariff, currency),
  };
}

export function summarizePeriod({
  timeline,
  previous,
  pricing,
}: {
  timeline: Timeline;
  previous: PreviousPeriod | null;
  pricing: Pick<Account, "tariff" | "currency">;
}): UsageSummary {
  const counts = countDaysByQuality(timeline);
  return {
    ...counts,
    coveragePercent: (counts.availableDays / counts.expectedDays) * 100,
    usage: summarizeUsage(availableDays(timeline), pricing),
    comparison: comparePeriods(timeline, previous),
  };
}
