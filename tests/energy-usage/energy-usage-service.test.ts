import { describe, expect, it, vi } from "vitest";
import { accountIdSchema } from "@/features/accounts/domain/account";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import { DataProviderError } from "@/features/energy-usage/data/repositories/energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { toUsageViewState } from "@/features/energy-usage/services/usage-view-state";
import { dateRange } from "@/lib/dates/date-range";
import type { RangeSelection } from "@/lib/dates/range-selection";
import { readingsFrom, repeat, testAccount } from "../support/builders";
import { failingRepository } from "../support/failing-repository";

const account = testAccount({ from: "2026-01-01", to: "2026-01-30" });

function serviceWith(days: Parameters<typeof readingsFrom>[1]) {
  return new EnergyUsageService(
    new MockEnergyRepository([
      { account, readings: readingsFrom("2026-01-01", days, account) },
    ]),
  );
}

const custom = (from: string, to: string): RangeSelection => ({
  kind: "custom",
  range: dateRange(from, to),
});

describe("usage report", () => {
  it("resolves a preset and compares it with the period before", async () => {
    const service = serviceWith([
      ...repeat(5, 16),
      ...repeat(10, 7),
      ...repeat(15, 7),
    ]);
    const result = await service.getUsage(account.id, {
      kind: "preset",
      days: 7,
    });
    expect(result).toMatchObject({
      ok: true,
      value: {
        range: { from: "2026-01-24", to: "2026-01-30" },
        summary: {
          usage: {
            totalWh: 105_000,
            averageDailyWh: 15_000,
            estimatedCost: { amountMinor: 2_625 },
          },
          comparison: {
            kind: "comparable",
            previousRange: { from: "2026-01-17", to: "2026-01-23" },
            previousTotalWh: 70_000,
            percentageChange: 50,
          },
        },
      },
    });
  });

  it("has no comparison when the previous period starts before coverage", async () => {
    const result = await serviceWith(repeat(5, 30)).getUsage(
      account.id,
      custom("2026-01-10", "2026-01-20"),
    );
    expect(result).toMatchObject({
      value: {
        summary: {
          comparison: {
            kind: "unavailable",
            reason: "previous-period-outside-coverage",
          },
        },
      },
    });
  });

  it("gives the same total in the summary, the series and the daily history", async () => {
    const result = await serviceWith([
      ...repeat(4.2, 10),
      "missing",
      ...repeat({ estimatedKwh: 3.1 }, 5),
      ...repeat(6.7, 14),
    ]).getUsage(account.id, custom("2026-01-01", "2026-01-30"));
    if (!result.ok) throw new Error("Expected a usage report.");
    const { summary, series, days } = result.value;

    const seriesTotal = series.buckets.reduce(
      (sum, bucket) => sum + (bucket.totalWh ?? 0),
      0,
    );
    const historyTotal = days.reduce(
      (sum, day) => sum + (day.quality === "missing" ? 0 : day.consumptionWh),
      0,
    );
    expect(summary.usage).toMatchObject({ totalWh: 151_300 });
    expect(seriesTotal).toBe(151_300);
    expect(historyTotal).toBe(151_300);
  });
});

describe("view state", () => {
  const range = custom("2026-01-01", "2026-01-03");

  async function stateOf(
    service: EnergyUsageService,
    selection = range,
    id = account.id,
  ) {
    return toUsageViewState(await service.getUsage(id, selection));
  }

  it("is success when every day has data", async () => {
    expect(
      await stateOf(serviceWith([1, 0, { estimatedKwh: 2 }])),
    ).toMatchObject({
      status: "success",
      report: { range: { from: "2026-01-01", to: "2026-01-03" } },
    });
  });

  it("is partial when some days are missing", async () => {
    expect(await stateOf(serviceWith([1, "missing", 2]))).toMatchObject({
      status: "partial",
      report: { summary: { missingDays: 1 } },
    });
  });

  it("is empty when no day has data", async () => {
    expect(await stateOf(serviceWith([]))).toMatchObject({
      status: "empty",
      report: { summary: { usage: { kind: "no-data" } } },
    });
  });

  it("is not-found for an unknown account", async () => {
    const id = accountIdSchema.parse("acc-unknown");
    expect(await stateOf(serviceWith([]), range, id)).toEqual({
      status: "not-found",
      accountId: "acc-unknown",
    });
  });

  it.each([
    ["starts before coverage", custom("2025-12-31", "2026-01-05")],
    ["ends after coverage", custom("2026-01-25", "2026-01-31")],
    ["is a preset longer than coverage", { kind: "preset", days: 90 }],
  ] satisfies [string, RangeSelection][])(
    "is out-of-coverage when the range %s",
    async (_name, selection) => {
      expect(await stateOf(serviceWith([]), selection)).toMatchObject({
        status: "out-of-coverage",
        coverage: { from: "2026-01-01", to: "2026-01-30" },
      });
    },
  );

  it("is provider-failure, without the cause, when the provider fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new DataProviderError("connection refused");
    const service = new EnergyUsageService(failingRepository(cause));

    expect(await stateOf(service)).toEqual({ status: "provider-failure" });
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(String), cause);
    log.mockRestore();
  });

  it("lets a programming error escape", async () => {
    const service = new EnergyUsageService(
      failingRepository(new TypeError("bug")),
    );
    await expect(stateOf(service)).rejects.toThrow(TypeError);
  });
});
