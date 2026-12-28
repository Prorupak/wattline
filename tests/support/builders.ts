import {
  accountSchema,
  type Account,
} from "@/features/accounts/domain/account";
import { fromKwh } from "@/features/energy-usage/domain/schemas/energy";
import {
  readingIdSchema,
  type EnergyReading,
} from "@/features/energy-usage/domain/schemas/energy-reading";
import { addDays, isoDate } from "@/lib/dates/iso-date";

export function testAccount({
  id = "acc-test",
  from = "2026-01-01",
  to = "2026-12-31",
}: { id?: string; from?: string; to?: string } = {}): Account {
  return accountSchema.parse({
    id,
    reference: "TEST-1",
    displayName: "Test account",
    type: "residential",
    meter: { id: `meter-${id}`, serialNumber: "TEST-METER" },
    timezone: "Europe/London",
    currency: "GBP",
    tariff: { name: "Test flat rate", microsPerKwh: 250_000 },
    coverage: { from, to },
  });
}

type DaySpec = number | { estimatedKwh: number } | "missing";

/** Consecutive daily readings. A plain number is a measured kWh value. */
export function readingsFrom(
  start: string,
  days: readonly DaySpec[],
  account: Account = testAccount(),
): EnergyReading[] {
  return days.map((day, index): EnergyReading => {
    const date = addDays(isoDate(start), index);
    const identity = {
      id: readingIdSchema.parse(`${account.meter.id}:${date}`),
      accountId: account.id,
      meterId: account.meter.id,
      date,
    };
    if (day === "missing") return { ...identity, quality: "missing" };
    if (typeof day === "number") {
      return {
        ...identity,
        quality: "measured",
        consumptionWh: fromKwh(day),
      };
    }
    return {
      ...identity,
      quality: "estimated",
      consumptionWh: fromKwh(day.estimatedKwh),
    };
  });
}

export function repeat<T>(value: T, times: number): T[] {
  return Array.from({ length: times }, () => value);
}
