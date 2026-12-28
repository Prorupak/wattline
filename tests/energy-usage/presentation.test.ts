import { describe, expect, it } from "vitest";
import { wattHours } from "@/features/energy-usage/domain/schemas/energy";
import {
  formatDate,
  formatDateRange,
  formatKwh,
  formatUnitRate,
} from "@/features/energy-usage/presentation/format";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import {
  comparisonDirection,
  describeComparison,
  qualitySpans,
  lastReadingDate,
  toChartPoints,
  toCoverageGroups,
} from "@/features/energy-usage/presentation/view-model";
import { dateRange } from "@/lib/dates/date-range";
import { isoDate } from "@/lib/dates/iso-date";
import { residentialReport, service } from "../support/reports";

describe("formatting", () => {
  it.each([
    [0, "0 kWh"],
    [40, "0.0 kWh"],
    [11_550, "11.6 kWh"],
    [1_234_000, "1,234.0 kWh"],
  ])("writes %i Wh as %s", (wh, text) => {
    expect(formatKwh(wattHours(wh))).toBe(text);
  });

  it("writes calendar days without shifting them", () => {
    expect(formatDate(isoDate("2026-03-01"))).toBe("1 Mar 2026");
    expect(formatDateRange(dateRange("2026-11-01", "2026-11-30"))).toMatch(
      /^1\s?–\s?30 Nov 2026$/,
    );
  });

  it("writes the unit rate from millionths of a pound", () => {
    expect(formatUnitRate({ name: "Flat", microsPerKwh: 285_000 }, "GBP")).toBe(
      "£0.285 per kWh",
    );
  });
});

describe("chart points", () => {
  it("keeps a gap, a recorded zero and an estimate apart", async () => {
    const gap = await residentialReport("2026-11-10", "2026-11-13");
    expect(
      toChartPoints(gap.series).map(({ kwh, estimated }) => [
        kwh === null,
        estimated,
      ]),
    ).toEqual([
      [false, false],
      [true, false],
      [false, true],
      [false, true],
    ]);

    const zero = await residentialReport("2026-07-09", "2026-07-09");
    expect(toChartPoints(zero.series)[0]).toMatchObject({
      kwh: 0,
      value: "0 kWh",
    });
  });

  it("does not call a week estimated for a few estimated days", async () => {
    const report = await residentialReport("2026-06-01", "2026-07-31");
    const week = toChartPoints(report.series).find(
      (point) => point.key === "2026-06-15",
    );
    expect(week?.estimated).toBe(false);
    expect(week?.details).toContain("2 estimated");
  });

  it("says what each single day is", async () => {
    const report = await residentialReport("2026-11-10", "2026-11-13");
    expect(toChartPoints(report.series).map((point) => point.details)).toEqual([
      ["Measured"],
      ["No reading"],
      ["Estimated"],
      ["Estimated"],
    ]);
  });

  it("separates a week cut by the range from a week with lost readings", async () => {
    // 1 March 2026 is a Sunday. The meter outage runs from 9 to 18 March.
    const report = await residentialReport("2026-03-01", "2026-04-30");
    const points = toChartPoints(report.series);

    expect(points[0]).toMatchObject({
      shortened: true,
      details: ["Readings on 1 of 1 day", "Part week: 1 of 7 days"],
    });
    expect(points.find((point) => point.key === "2026-03-16")).toMatchObject({
      shortened: false,
      details: ["Readings on 4 of 7 days", "3 missing"],
    });
    expect(points.find((point) => point.key === "2026-03-09")).toMatchObject({
      kwh: null,
      value: "No reading",
      details: ["Readings on 0 of 7 days", "7 missing"],
    });
  });

  it("marks both cut months of a long range", async () => {
    const report = await residentialReport("2025-12-15", "2026-05-20");
    const points = toChartPoints(report.series);

    expect(points[0]?.details).toContain("Part month: 17 of 31 days");
    expect(points.at(-1)?.details).toContain("Part month: 20 of 31 days");
    expect(points.filter((point) => point.shortened)).toHaveLength(2);
    expect(points[0]?.tick).toMatch(/\*$/);
  });

  it("reports the last day that has a reading", async () => {
    const report = await residentialReport("2026-03-01", "2026-03-12");
    expect(lastReadingDate(report.days)).toBe("2026-03-08");
  });
});

describe("describeComparison", () => {
  it("gives the reason when there is nothing to compare with", () => {
    expect(
      describeComparison({
        kind: "unavailable",
        reason: "previous-period-outside-coverage",
      }),
    ).toBe("No earlier period of the same length to compare with.");
  });

  it("says which way the daily average moved", () => {
    expect(
      describeComparison({
        kind: "comparable",
        previousRange: dateRange("2026-10-02", "2026-10-31"),
        previousTotalWh: wattHours(1000),
        percentageChange: -3.46,
      }),
    ).toMatch(/^Daily average 3\.5% lower than 2\s?–\s?31 Oct 2026\.$/);
  });
});

describe("comparison wording", () => {
  it.each([
    ["insufficient-current-data"],
    ["insufficient-previous-data"],
  ] as const)("states the coverage rule for %s", (reason) => {
    expect(describeComparison({ kind: "unavailable", reason })).toMatch(
      /at least 90% of days/,
    );
  });

  it.each([
    [12, "higher"],
    [-12, "lower"],
    [0.01, "unchanged"],
  ] as const)("reads a change of %d%% as %s", (percentageChange, direction) => {
    expect(
      comparisonDirection({
        kind: "comparable",
        previousRange: dateRange("2026-10-02", "2026-10-31"),
        previousTotalWh: wattHours(1000),
        percentageChange,
      }),
    ).toBe(direction);
  });
});

describe("coverage details", () => {
  it("joins neighbouring days into spans", async () => {
    // Lost days inside this range: 9 to 18 March.
    const report = await residentialReport("2026-03-01", "2026-03-31");
    const [first, ...rest] = qualitySpans(report.days, "missing");

    expect(first).toMatch(/^9\s?–\s?18 Mar 2026$/);
    expect(rest).toEqual([]);

    const november = await residentialReport("2026-11-10", "2026-11-14");
    expect(qualitySpans(november.days, "estimated")).toEqual([
      expect.stringMatching(/^12\s?–\s?13 Nov 2026$/),
    ]);
  });

  it("names every day of the strip", async () => {
    const report = await residentialReport("2026-11-10", "2026-11-12");
    const groups = toCoverageGroups(report.series, report.days);

    expect(
      groups.flatMap((group) => group.days.map((day) => day.label)),
    ).toEqual([
      "10 Nov 2026: Measured",
      "11 Nov 2026: No reading",
      "12 Nov 2026: Estimated",
    ]);
  });
});

describe("loadUsage", () => {
  it.each([
    [{}, "partial", "acc-residential-01"],
    [{ account: "acc-commercial-01" }, "success", "acc-commercial-01"],
    [{ from: "2026-03-10", to: "2026-03-16" }, "empty", "acc-residential-01"],
    [
      { from: "2026-12-01", to: "2026-12-02" },
      "out-of-coverage",
      "acc-residential-01",
    ],
    [{ account: "acc-nobody" }, "not-found", "acc-nobody"],
    [{ from: "yesterday" }, "validation-failure", "acc-residential-01"],
    [{ account: "NOPE" }, "validation-failure", undefined],
  ])("maps %o to %s", async (params, status, accountId) => {
    const loaded = await loadUsage(service, params);
    expect(loaded.state.status).toBe(status);
    expect(loaded.accountId).toBe(accountId);
  });

  it.each([
    [{}],
    [{ from: "2026-12-01", to: "2026-12-02" }],
    [{ from: "2026-03-31", to: "2026-03-01" }],
  ])("offers the account's coverage to the filter for %o", async (params) => {
    expect((await loadUsage(service, params)).coverage).toEqual(
      dateRange("2025-12-01", "2026-11-30"),
    );
  });
});
