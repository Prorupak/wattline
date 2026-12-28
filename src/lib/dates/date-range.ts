import { z } from "zod";
import {
  addDays,
  daysBetween,
  isoDateSchema,
  lastDayOfMonth,
  lastDayOfWeek,
  type IsoDate,
} from "./iso-date";

export const dateRangeSchema = z
  .object({ from: isoDateSchema, to: isoDateSchema })
  .refine(({ from, to }) => from <= to, {
    error: "The end date must not be before the start date.",
    path: ["to"],
  })
  .brand<"DateRange">();

/** Both ends are included. */
export type DateRange = z.infer<typeof dateRangeSchema>;

export function dateRange(from: string, to: string): DateRange {
  return dateRangeSchema.parse({ from, to });
}

export function countDays({ from, to }: DateRange): number {
  return daysBetween(from, to) + 1;
}

export function eachDay(range: DateRange): IsoDate[] {
  return Array.from({ length: countDays(range) }, (_, index) =>
    addDays(range.from, index),
  );
}

export function includesDate(range: DateRange, date: IsoDate): boolean {
  return range.from <= date && date <= range.to;
}

export function containsRange(outer: DateRange, inner: DateRange): boolean {
  return outer.from <= inner.from && inner.to <= outer.to;
}

export function previousRange(range: DateRange): DateRange {
  return dateRange(
    addDays(range.from, -countDays(range)),
    addDays(range.from, -1),
  );
}

export type Granularity = "day" | "week" | "month";

const LAST_DAY_OF_PERIOD = {
  day: (date) => date,
  week: lastDayOfWeek,
  month: lastDayOfMonth,
} satisfies Record<Granularity, (date: IsoDate) => IsoDate>;

export function splitRange(
  range: DateRange,
  granularity: Granularity,
): DateRange[] {
  const parts: DateRange[] = [];
  let from = range.from;
  while (from <= range.to) {
    const periodEnd = LAST_DAY_OF_PERIOD[granularity](from);
    const to = periodEnd < range.to ? periodEnd : range.to;
    parts.push(dateRange(from, to));
    from = addDays(to, 1);
  }
  return parts;
}

/** How many days a whole calendar day, week or month has around this date. */
export function periodLength(date: IsoDate, granularity: Granularity): number {
  switch (granularity) {
    case "day":
      return 1;
    case "week":
      return 7;
    case "month":
      return Number(lastDayOfMonth(date).slice(-2));
  }
}
