import { isoDate, type IsoDate } from "@/lib/dates/iso-date";

/*
 * The calendar works in local `Date`s. Only the year, month and day cross this
 * boundary, so the browser's timezone cannot move a day.
 */

export function toCalendarDate(date: IsoDate): Date {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function fromCalendarDate(date: Date): IsoDate {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return isoDate(`${date.getFullYear()}-${month}-${day}`);
}
