import { describe, expect, it } from "vitest";
import {
  fromKwh,
  toKwh,
  wattHours,
  wattHoursSchema,
} from "@/features/energy-usage/domain/schemas/energy";
import { energyReadingSchema } from "@/features/energy-usage/domain/schemas/energy-reading";

const identity = {
  id: "reading-1",
  accountId: "acc-test",
  meterId: "meter-1",
  date: "2026-01-01",
};

describe("watt-hours", () => {
  it("converts to and from kilowatt-hours", () => {
    expect(toKwh(wattHours(12_345))).toBe(12.345);
    expect(toKwh(wattHours(0))).toBe(0);
    expect(fromKwh(12.3456)).toBe(12_346);
  });

  it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY, "10"])(
    "rejects %s",
    (value) => {
      expect(wattHoursSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("energy readings", () => {
  it.each([
    ["measured", { quality: "measured", consumptionWh: 9_000 }],
    ["estimated", { quality: "estimated", consumptionWh: 9_000 }],
    ["true zero", { quality: "measured", consumptionWh: 0 }],
    ["missing", { quality: "missing" }],
  ])("accepts a %s reading", (_name, fields) => {
    expect(
      energyReadingSchema.safeParse({ ...identity, ...fields }).success,
    ).toBe(true);
  });

  it.each([
    ["missing reading with a value", { quality: "missing", consumptionWh: 0 }],
    ["measured reading without a value", { quality: "measured" }],
    ["negative reading", { quality: "measured", consumptionWh: -5 }],
    ["unknown quality", { quality: "guess", consumptionWh: 5 }],
  ])("rejects a %s", (_name, fields) => {
    expect(
      energyReadingSchema.safeParse({ ...identity, ...fields }).success,
    ).toBe(false);
  });
});
