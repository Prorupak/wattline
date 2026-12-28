import { UTCDate } from "@date-fns/utc";
import type { Tariff } from "@/features/accounts/domain/account";
import type { Currency } from "@/lib/currency/money";
import type { DateRange } from "@/lib/dates/date-range";
import type { IsoDate } from "@/lib/dates/iso-date";
import { toKwh, type WattHours } from "../domain/schemas/energy";

const LOCALE = "en-GB";

const kwh = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** One decimal place, except a recorded zero, which reads as exactly zero. */
export function formatKwhValue(energy: WattHours): string {
  return energy === 0 ? "0" : kwh.format(toKwh(energy));
}

export function formatKwh(energy: WattHours): string {
  return `${formatKwhValue(energy)} kWh`;
}

// Calendar days are formatted in UTC so that no timezone can shift them.
function dateFormat(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" });
}

const fullDate = dateFormat({
  day: "numeric",
  month: "short",
  year: "numeric",
});
const weekdayDate = dateFormat({
  weekday: "short",
  day: "numeric",
  month: "short",
});
const shortDate = dateFormat({ day: "numeric", month: "short" });
const monthName = dateFormat({ month: "short" });

export function formatDate(date: IsoDate): string {
  return fullDate.format(new UTCDate(date));
}

export function formatWeekday(date: IsoDate): string {
  return weekdayDate.format(new UTCDate(date));
}

export function formatDayTick(date: IsoDate): string {
  return shortDate.format(new UTCDate(date));
}

export function formatMonthTick(date: IsoDate): string {
  return monthName.format(new UTCDate(date));
}

export function formatDateRange({ from, to }: DateRange): string {
  return from === to
    ? formatDate(from)
    : fullDate.formatRange(new UTCDate(from), new UTCDate(to));
}

const MICROS_PER_MAJOR_UNIT = 1_000_000;

export function formatUnitRate(tariff: Tariff, currency: Currency): string {
  const price = new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: 3,
    maximumFractionDigits: 6,
  }).format(tariff.microsPerKwh / MICROS_PER_MAJOR_UNIT);
  return `${price} per kWh`;
}

export function formatDays(count: number): string {
  return count === 1 ? "1 day" : `${count} days`;
}
