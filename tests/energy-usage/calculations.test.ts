import { describe, expect, it } from "vitest";
import { comparePeriods } from "@/features/energy-usage/domain/calculations/comparison";
import { estimateCost } from "@/features/energy-usage/domain/calculations/cost";
import {
  buildSeries,
  granularityFor,
} from "@/features/energy-usage/domain/calculations/series";
import { summarizePeriod } from "@/features/energy-usage/domain/calculations/summary";
import { buildTimeline } from "@/features/energy-usage/domain/calculations/timeline";
import {
  fromKwh,
  wattHours,
} from "@/features/energy-usage/domain/schemas/energy";
import type { EnergyReading } from "@/features/energy-usage/domain/schemas/energy-reading";
import { dateRange } from "@/lib/dates/date-range";
import { readingsFrom, repeat, testAccount } from "../support/builders";

const pricing = testAccount();

function summarize(from: string, to: string, readings: EnergyReading[]) {
  return summarizePeriod({
    timeline: buildTimeline(dateRange(from, to), readings),
    previous: null,
    pricing,
  });
}

describe("timeline", () => {
  it("fills days without a record as missing and drops days outside the range", () => {
    const readings = readingsFrom("2026-01-01", [9, 0, "missing"]);
    expect(
      buildTimeline(dateRange("2026-01-02", "2026-01-04"), readings),
    ).toEqual([
      { date: "2026-01-02", quality: "measured", consumptionWh: 0 },
      { date: "2026-01-03", quality: "missing" },
      { date: "2026-01-04", quality: "missing" },
    ]);
  });
});

describe("summary", () => {
  it("reports total, average, peak and cost over the days with data", () => {
    const summary = summarize(
      "2026-01-01",
      "2026-01-05",
      readingsFrom("2026-01-01", [10, 14, "missing", { estimatedKwh: 6 }, 0]),
    );
    expect(summary).toEqual({
      expectedDays: 5,
      availableDays: 4,
      estimatedDays: 1,
      missingDays: 1,
      coveragePercent: 80,
      usage: {
        kind: "available",
        totalWh: 30_000,
        averageDailyWh: 7_500,
        peak: { date: "2026-01-02", consumptionWh: 14_000 },
        estimatedCost: { amountMinor: 750, currency: "GBP" },
      },
      comparison: {
        kind: "unavailable",
        reason: "previous-period-outside-coverage",
      },
    });
  });

  it("rounds the daily average to the nearest watt-hour", () => {
    const { usage } = summarize(
      "2026-01-01",
      "2026-01-03",
      readingsFrom("2026-01-01", [0.001, 0.002, 0.002]),
    );
    expect(usage).toMatchObject({ totalWh: 5, averageDailyWh: 2 });
  });

  it("gives a tied peak to the earliest date", () => {
    const { usage } = summarize(
      "2026-01-01",
      "2026-01-03",
      readingsFrom("2026-01-01", [3, 8, 8]),
    );
    expect(usage).toMatchObject({ peak: { date: "2026-01-02" } });
  });

  it("has no usage figures when every day is missing", () => {
    const summary = summarize("2026-01-01", "2026-01-02", []);
    expect(summary.usage).toEqual({ kind: "no-data" });
    expect(summary).toMatchObject({ missingDays: 2, coveragePercent: 0 });
  });

  it("keeps recorded zeros distinct from missing data", () => {
    const { usage } = summarize(
      "2026-01-01",
      "2026-01-02",
      readingsFrom("2026-01-01", [0, 0]),
    );
    expect(usage).toEqual({
      kind: "available",
      totalWh: 0,
      averageDailyWh: 0,
      peak: { date: "2026-01-01", consumptionWh: 0 },
      estimatedCost: { amountMinor: 0, currency: "GBP" },
    });
  });
});

describe("estimated cost", () => {
  const tariff = { name: "Flat", microsPerKwh: 285_000 };

  it.each([
    [0, 0],
    [1_000, 29],
    [3_000, 86],
    [10_500, 299],
  ])("prices %i Wh at £0.285 per kWh as %i pence", (energy, amountMinor) => {
    expect(estimateCost(wattHours(energy), tariff, "GBP")).toEqual({
      amountMinor,
      currency: "GBP",
    });
  });
});

describe("comparison", () => {
  const range = dateRange("2026-02-11", "2026-02-20");
  const previousRange = dateRange("2026-02-01", "2026-02-10");

  function compare(
    current: Parameters<typeof readingsFrom>[1],
    previous: Parameters<typeof readingsFrom>[1],
  ) {
    return comparePeriods(
      buildTimeline(range, readingsFrom(range.from, current)),
      {
        range: previousRange,
        timeline: buildTimeline(
          previousRange,
          readingsFrom(previousRange.from, previous),
        ),
      },
    );
  }

  it("reports the change against the previous period", () => {
    expect(compare(repeat(12, 10), repeat(10, 10))).toEqual({
      kind: "comparable",
      previousRange,
      previousTotalWh: 100_000,
      percentageChange: 20,
    });
  });

  it("compares daily averages, so a gap does not look like a saving", () => {
    expect(
      compare([...repeat(12, 9), "missing"], repeat(10, 10)),
    ).toMatchObject({ kind: "comparable", percentageChange: 20 });
  });

  it("reports a fall to zero as minus 100 percent", () => {
    expect(compare(repeat(0, 10), repeat(10, 10))).toMatchObject({
      percentageChange: -100,
    });
  });

  it("does not divide by a zero baseline", () => {
    expect(compare(repeat(12, 10), repeat(0, 10))).toEqual({
      kind: "zero-baseline",
      previousRange,
    });
  });

  it("needs 90 percent coverage in both periods", () => {
    const eightDays = [...repeat(10, 8), ...repeat("missing" as const, 2)];
    expect(compare(eightDays, repeat(10, 10))).toEqual({
      kind: "unavailable",
      reason: "insufficient-current-data",
    });
    expect(compare(repeat(10, 10), eightDays)).toEqual({
      kind: "unavailable",
      reason: "insufficient-previous-data",
    });
  });
});

describe("series", () => {
  it.each([
    ["2026-01-01", "2026-01-31", "day"],
    ["2026-01-01", "2026-02-01", "week"],
    ["2026-01-01", "2026-04-30", "week"],
    ["2026-01-01", "2026-05-01", "month"],
  ])("%s to %s is grouped by %s", (from, to, granularity) => {
    expect(granularityFor(dateRange(from, to))).toBe(granularity);
  });

  it("gives a missing day a null total and a zero day a zero total", () => {
    const range = dateRange("2026-01-01", "2026-01-02");
    const timeline = buildTimeline(
      range,
      readingsFrom("2026-01-01", ["missing", 0]),
    );
    expect(buildSeries(range, timeline).buckets).toEqual([
      {
        from: "2026-01-01",
        to: "2026-01-01",
        totalWh: null,
        expectedDays: 1,
        availableDays: 0,
        estimatedDays: 0,
        missingDays: 1,
      },
      {
        from: "2026-01-02",
        to: "2026-01-02",
        totalWh: 0,
        expectedDays: 1,
        availableDays: 1,
        estimatedDays: 0,
        missingDays: 0,
      },
    ]);
  });

  it("aggregates weeks and reports the days behind each total", () => {
    // 2026-01-01 is a Thursday, so the first week has four days.
    const range = dateRange("2026-01-01", "2026-02-01");
    const timeline = buildTimeline(
      range,
      readingsFrom("2026-01-01", [
        1,
        "missing",
        { estimatedKwh: 2 },
        4,
        ...repeat(1, 7),
        ...repeat("missing" as const, 7),
        ...repeat(3, 14),
      ]),
    );
    const { granularity, buckets } = buildSeries(range, timeline);
    expect(granularity).toBe("week");
    expect(buckets.map((bucket) => bucket.totalWh)).toEqual([
      fromKwh(7),
      fromKwh(7),
      null,
      fromKwh(21),
      fromKwh(21),
    ]);
    expect(buckets[0]).toEqual({
      from: "2026-01-01",
      to: "2026-01-04",
      totalWh: 7_000,
      expectedDays: 4,
      availableDays: 3,
      estimatedDays: 1,
      missingDays: 1,
    });
  });
});
