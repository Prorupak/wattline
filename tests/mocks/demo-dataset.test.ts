import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { toKwh } from "@/features/energy-usage/domain/schemas/energy";
import {
  energyReadingSchema,
  type EnergyReading,
} from "@/features/energy-usage/domain/schemas/energy-reading";
import { eachDay } from "@/lib/dates/date-range";
import { isWeekend } from "@/lib/dates/iso-date";
import {
  DEMO_COVERAGE,
  commercialAccount,
  residentialAccount,
} from "@/mocks/fixtures/accounts";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";

// Update this only when you change the demo data on purpose.
const DATASET_SHA256 =
  "ff9525d7106984d2fda096cc86eca7d382e714c7fa86286d9b93d194862c8059";

const dataset = createDemoDataset();

function readingsOf(accountId: string): readonly EnergyReading[] {
  const entry = dataset.find(({ account }) => account.id === accountId);
  if (entry === undefined) throw new Error(`No dataset for ${accountId}`);
  return entry.readings;
}

function kwhValues(
  accountId: string,
  include: (reading: EnergyReading) => boolean = () => true,
): number[] {
  return readingsOf(accountId).flatMap((reading) =>
    reading.quality !== "missing" && include(reading)
      ? [toKwh(reading.consumptionWh)]
      : [],
  );
}

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

describe("demo dataset", () => {
  it("is identical in every environment", () => {
    const hash = createHash("sha256")
      .update(JSON.stringify(dataset))
      .digest("hex");
    expect(hash).toBe(DATASET_SHA256);
  });

  it("covers the 365 documented days", () => {
    const days = eachDay(DEMO_COVERAGE);
    expect(days).toHaveLength(365);
    expect(days.at(0)).toBe("2025-12-01");
    expect(days.at(-1)).toBe("2026-11-30");
  });

  describe.each([residentialAccount, commercialAccount])(
    "$displayName",
    (account) => {
      const readings = readingsOf(account.id);

      it("has one valid record per day, in order, for its own meter", () => {
        expect(readings.map((reading) => reading.date)).toEqual(
          eachDay(DEMO_COVERAGE),
        );
        for (const reading of readings) {
          expect(energyReadingSchema.safeParse(reading).success).toBe(true);
          expect(reading.accountId).toBe(account.id);
          expect(reading.meterId).toBe(account.meter.id);
        }
      });

      it("contains missing, estimated and true zero days", () => {
        const count = (match: (reading: EnergyReading) => boolean) =>
          readings.filter(match).length;
        expect(count((r) => r.quality === "missing")).toBeGreaterThan(5);
        expect(count((r) => r.quality === "estimated")).toBeGreaterThan(2);
        expect(
          count((r) => r.quality === "measured" && r.consumptionWh === 0),
        ).toBe(1);
      });
    },
  );

  it("gives the household more use at weekends and in winter", () => {
    const { id } = residentialAccount;
    expect(mean(kwhValues(id, (r) => isWeekend(r.date)))).toBeGreaterThan(
      mean(kwhValues(id, (r) => !isWeekend(r.date))),
    );
    expect(
      mean(kwhValues(id, (r) => r.date.startsWith("2026-01"))),
    ).toBeGreaterThan(
      mean(kwhValues(id, (r) => r.date.startsWith("2026-06"))) * 1.2,
    );
  });

  it("gives the business far less use at weekends", () => {
    const { id } = commercialAccount;
    expect(mean(kwhValues(id, (r) => isWeekend(r.date)))).toBeLessThan(
      mean(kwhValues(id, (r) => !isWeekend(r.date))) * 0.35,
    );
  });

  it("keeps daily values within a believable range", () => {
    expect(Math.max(...kwhValues(residentialAccount.id))).toBeLessThan(30);
    expect(Math.max(...kwhValues(commercialAccount.id))).toBeLessThan(400);
    expect(mean(kwhValues(residentialAccount.id))).toBeGreaterThan(8);
    expect(mean(kwhValues(commercialAccount.id))).toBeGreaterThan(120);
  });
});
