import type { Account } from "@/features/accounts/domain/account";
import {
  fromKwh,
  wattHours,
} from "@/features/energy-usage/domain/schemas/energy";
import {
  readingIdSchema,
  type EnergyReading,
} from "@/features/energy-usage/domain/schemas/energy-reading";
import { eachDay, type DateRange } from "@/lib/dates/date-range";
import { isWeekend, monthOf, type IsoDate } from "@/lib/dates/iso-date";
import { createRandom } from "./prng";

type PerMonth<T> = readonly [T, T, T, T, T, T, T, T, T, T, T, T];

export type UsageProfile = {
  seed: number;
  weekdayKwh: number;
  weekendFactor: number;
  monthFactors: PerMonth<number>;
  maxDailyVariation: number;
};

export type UsageEvent = { range: DateRange; note: string } & (
  | { kind: "missing" }
  | { kind: "estimated" }
  | { kind: "zero" }
  | { kind: "scaled"; factor: number }
);

function indexByDate(events: readonly UsageEvent[]): Map<IsoDate, UsageEvent> {
  const eventByDate = new Map<IsoDate, UsageEvent>();
  for (const event of events) {
    for (const date of eachDay(event.range)) {
      if (eventByDate.has(date)) {
        throw new Error(`Two usage events cover ${date}.`);
      }
      eventByDate.set(date, event);
    }
  }
  return eventByDate;
}

export function generateReadings(
  account: Account,
  profile: UsageProfile,
  events: readonly UsageEvent[],
): EnergyReading[] {
  const random = createRandom(profile.seed);
  const eventByDate = indexByDate(events);

  return eachDay(account.coverage).map((date): EnergyReading => {
    const variation = 1 + (random() * 2 - 1) * profile.maxDailyVariation;
    const monthFactor = profile.monthFactors[monthOf(date) - 1] ?? 1;
    const typicalKwh =
      profile.weekdayKwh *
      (isWeekend(date) ? profile.weekendFactor : 1) *
      monthFactor *
      variation;

    const identity = {
      id: readingIdSchema.parse(`${account.meter.id}:${date}`),
      accountId: account.id,
      meterId: account.meter.id,
      date,
    };
    const event = eventByDate.get(date);
    switch (event?.kind) {
      case "missing":
        return { ...identity, quality: "missing" };
      case "zero":
        return {
          ...identity,
          quality: "measured",
          consumptionWh: wattHours(0),
        };
      case "estimated":
        return {
          ...identity,
          quality: "estimated",
          consumptionWh: fromKwh(typicalKwh),
        };
      case "scaled":
        return {
          ...identity,
          quality: "measured",
          consumptionWh: fromKwh(typicalKwh * event.factor),
        };
      case undefined:
        return {
          ...identity,
          quality: "measured",
          consumptionWh: fromKwh(typicalKwh),
        };
    }
  });
}
