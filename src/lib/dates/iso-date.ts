import { UTCDate } from "@date-fns/utc";
import {
  addDays as addDaysToDate,
  endOfMonth,
  endOfWeek,
  formatISO,
  isWeekend as isWeekendDate,
} from "date-fns";
import { z } from "zod";

export const isoDateSchema = z.iso
  .date({ error: "Expected a real calendar date written as YYYY-MM-DD." })
  .brand<"IsoDate">();

/** A calendar day with no time or timezone. ISO text sorts chronologically. */
export type IsoDate = z.infer<typeof isoDateSchema>;

export function isoDate(value: string): IsoDate {
  return isoDateSchema.parse(value);
}

function toUtc(date: IsoDate): UTCDate {
  return new UTCDate(date);
}

function fromUtc(date: UTCDate): IsoDate {
  return isoDate(formatISO(date, { representation: "date" }));
}

export function addDays(date: IsoDate, amount: number): IsoDate {
  return fromUtc(addDaysToDate(toUtc(date), amount));
}

/** Weeks run from Monday to Sunday. */
export function lastDayOfWeek(date: IsoDate): IsoDate {
  return fromUtc(endOfWeek(toUtc(date), { weekStartsOn: 1 }));
}

export function lastDayOfMonth(date: IsoDate): IsoDate {
  return fromUtc(endOfMonth(toUtc(date)));
}

export function isWeekend(date: IsoDate): boolean {
  return isWeekendDate(toUtc(date));
}

/** Month number from 1 to 12. */
export function monthOf(date: IsoDate): number {
  return toUtc(date).getMonth() + 1;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return (toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000;
}
