import { eachDay, type DateRange } from "@/lib/dates/date-range";
import type { IsoDate } from "@/lib/dates/iso-date";
import { wattHours, type WattHours } from "../schemas/energy";
import type { EnergyReading } from "../schemas/energy-reading";

export type AvailableDay = {
  date: IsoDate;
  quality: "measured" | "estimated";
  consumptionWh: WattHours;
};

export type UsageDay = AvailableDay | { date: IsoDate; quality: "missing" };

/** One entry for every day of a range, in date order. */
export type Timeline = readonly UsageDay[];

/** A day without a record is missing. Readings outside the range are ignored. */
export function buildTimeline(
  range: DateRange,
  readings: readonly EnergyReading[],
): Timeline {
  const readingByDate = new Map(
    readings.map((reading) => [reading.date, reading]),
  );
  return eachDay(range).map((date) => {
    const reading = readingByDate.get(date);
    if (reading === undefined || reading.quality === "missing") {
      return { date, quality: "missing" };
    }
    const { quality, consumptionWh } = reading;
    return { date, quality, consumptionWh };
  });
}

export function availableDays(timeline: Timeline): AvailableDay[] {
  return timeline.filter((day) => day.quality !== "missing");
}

export function totalConsumption(days: readonly AvailableDay[]): WattHours {
  return wattHours(days.reduce((sum, day) => sum + day.consumptionWh, 0));
}

export type DayCounts = {
  expectedDays: number;
  /** Measured plus estimated days. */
  availableDays: number;
  estimatedDays: number;
  missingDays: number;
};

export function countDaysByQuality(timeline: Timeline): DayCounts {
  const available = availableDays(timeline);
  return {
    expectedDays: timeline.length,
    availableDays: available.length,
    estimatedDays: available.filter((day) => day.quality === "estimated")
      .length,
    missingDays: timeline.length - available.length,
  };
}
