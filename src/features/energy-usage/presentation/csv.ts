import type { DateRange } from "@/lib/dates/date-range";
import type { UsageDay } from "../domain/calculations/timeline";
import { toKwh } from "../domain/schemas/energy";
import { QUALITY_LABELS } from "./view-model";

const HEADERS = ["Date", "Consumption (kWh)", "Reading quality"];

/**
 * A text cell. A leading apostrophe stops a spreadsheet from running text that
 * looks like a formula. Numbers do not pass through here.
 */
export function csvText(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** A missing reading leaves its cell empty. A recorded zero is written as 0. */
export function toCsv(days: readonly UsageDay[]): string {
  const rows = days.map((day) => [
    csvText(day.date),
    day.quality === "missing" ? "" : String(toKwh(day.consumptionWh)),
    csvText(QUALITY_LABELS[day.quality]),
  ]);
  return [HEADERS.map(csvText), ...rows]
    .map((row) => `${row.join(",")}\r\n`)
    .join("");
}

export function csvFileName(
  reference: string,
  { from, to }: DateRange,
): string {
  const safe = reference.replaceAll(/[^A-Za-z0-9-]/g, "-");
  return `wattline-demo-${safe}-${from}_${to}.csv`;
}
