import { describe, expect, it } from "vitest";
import {
  containsRange,
  countDays,
  dateRange,
  dateRangeSchema,
  eachDay,
  includesDate,
  previousRange,
  splitRange,
} from "@/lib/dates/date-range";
import { isoDate, isoDateSchema } from "@/lib/dates/iso-date";

describe("calendar dates", () => {
  it.each(["2026-01-31", "2024-02-29", "2000-02-29"])("accepts %s", (value) => {
    expect(isoDateSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    "2026-02-29",
    "2100-02-29",
    "2026-02-30",
    "2026-13-01",
    "2026-1-1",
    "2026-01-01T00:00:00Z",
    "01/02/2026",
    "",
  ])("rejects %j", (value) => {
    expect(isoDateSchema.safeParse(value).success).toBe(false);
  });
});

describe("date ranges", () => {
  it("rejects a reversed range", () => {
    expect(
      dateRangeSchema.safeParse({ from: "2026-02-02", to: "2026-02-01" })
        .success,
    ).toBe(false);
  });

  it.each([
    ["a single day", "2026-05-05", "2026-05-05", 1],
    ["a leap-year February boundary", "2024-02-28", "2024-03-01", 3],
    ["a common-year February boundary", "2026-02-28", "2026-03-01", 2],
    ["a year boundary", "2025-12-31", "2026-01-01", 2],
    ["the spring clock change", "2026-03-28", "2026-03-30", 3],
    ["the autumn clock change", "2026-10-24", "2026-10-26", 3],
    ["a leap year", "2024-01-01", "2024-12-31", 366],
  ])("counts both ends of %s", (_name, from, to, days) => {
    expect(countDays(dateRange(from, to))).toBe(days);
  });

  it("lists every day including both ends", () => {
    expect(eachDay(dateRange("2024-02-28", "2024-03-01"))).toEqual([
      "2024-02-28",
      "2024-02-29",
      "2024-03-01",
    ]);
  });

  it("includes both ends and nothing beyond them", () => {
    const range = dateRange("2026-01-10", "2026-01-12");
    expect(includesDate(range, isoDate("2026-01-09"))).toBe(false);
    expect(includesDate(range, isoDate("2026-01-10"))).toBe(true);
    expect(includesDate(range, isoDate("2026-01-12"))).toBe(true);
    expect(includesDate(range, isoDate("2026-01-13"))).toBe(false);
  });

  it("contains a range only when both ends fit", () => {
    const outer = dateRange("2026-01-01", "2026-01-31");
    expect(containsRange(outer, outer)).toBe(true);
    expect(containsRange(outer, dateRange("2025-12-31", "2026-01-05"))).toBe(
      false,
    );
    expect(containsRange(outer, dateRange("2026-01-05", "2026-02-01"))).toBe(
      false,
    );
  });
});

describe("previous range", () => {
  it.each([
    ["2026-01-01", "2026-01-07", "2025-12-25", "2025-12-31"],
    ["2026-03-01", "2026-03-31", "2026-01-29", "2026-02-28"],
    ["2024-03-01", "2024-03-01", "2024-02-29", "2024-02-29"],
  ])("%s to %s follows %s to %s", (from, to, previousFrom, previousTo) => {
    expect(previousRange(dateRange(from, to))).toEqual({
      from: previousFrom,
      to: previousTo,
    });
  });
});

describe("splitting a range", () => {
  it("starts weeks on Monday and clips the edges", () => {
    expect(splitRange(dateRange("2026-11-04", "2026-11-17"), "week")).toEqual([
      { from: "2026-11-04", to: "2026-11-08" },
      { from: "2026-11-09", to: "2026-11-15" },
      { from: "2026-11-16", to: "2026-11-17" },
    ]);
  });

  it("splits months across a year boundary and clips the edges", () => {
    expect(splitRange(dateRange("2025-12-15", "2026-02-10"), "month")).toEqual([
      { from: "2025-12-15", to: "2025-12-31" },
      { from: "2026-01-01", to: "2026-01-31" },
      { from: "2026-02-01", to: "2026-02-10" },
    ]);
  });
});
