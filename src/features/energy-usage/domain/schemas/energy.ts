import { z } from "zod";

export const wattHoursSchema = z.int().nonnegative().brand<"WattHours">();

export type WattHours = z.infer<typeof wattHoursSchema>;

export function wattHours(value: number): WattHours {
  return wattHoursSchema.parse(value);
}

export const WATT_HOURS_PER_KWH = 1000;

export function toKwh(energy: WattHours): number {
  return energy / WATT_HOURS_PER_KWH;
}

/** Rounds to the nearest whole watt-hour. */
export function fromKwh(kwh: number): WattHours {
  return wattHours(Math.round(kwh * WATT_HOURS_PER_KWH));
}
