import { describe, expect, it } from "vitest";
import { dateRange } from "@/lib/dates/date-range";
import {
  detectPreset,
  rangeSelectionSchema,
  resolveSelection,
  validateRangeDraft,
} from "@/lib/dates/range-selection";

const coverage = dateRange("2025-12-01", "2026-11-30");

describe("range selection", () => {
  it.each([
    [7, "2026-11-24"],
    [30, "2026-11-01"],
    [90, "2026-09-02"],
    [365, "2025-12-01"],
  ] as const)(
    "resolves the last %i days from the end of coverage",
    (days, from) => {
      expect(resolveSelection({ kind: "preset", days }, coverage)).toEqual({
        ok: true,
        value: { from, to: "2026-11-30" },
      });
    },
  );

  it("counts 365 days back across a leap day", () => {
    const leapYear = dateRange("2024-01-01", "2024-12-31");
    expect(
      resolveSelection({ kind: "preset", days: 365 }, leapYear),
    ).toMatchObject({ ok: true, value: { from: "2024-01-02" } });
  });

  it("returns a custom range unchanged", () => {
    const range = dateRange("2026-02-01", "2026-02-10");
    expect(resolveSelection({ kind: "custom", range }, coverage)).toEqual({
      ok: true,
      value: range,
    });
  });

  it("rejects a selection that reaches outside coverage", () => {
    const short = dateRange("2026-11-01", "2026-11-30");
    expect(resolveSelection({ kind: "preset", days: 90 }, short)).toEqual({
      ok: false,
      error: {
        kind: "out-of-coverage",
        requested: dateRange("2026-09-02", "2026-11-30"),
        coverage: short,
      },
    });
  });

  it("rejects a preset length that is not offered", () => {
    expect(
      rangeSelectionSchema.safeParse({ kind: "preset", days: 14 }).success,
    ).toBe(false);
  });
});

describe("preset detection", () => {
  it.each([
    ["2026-11-24", 7],
    ["2026-11-01", 30],
    ["2026-09-02", 90],
    ["2025-12-01", 365],
  ])("reads %s to the end of coverage as %i days", (from, days) => {
    expect(detectPreset(dateRange(from, "2026-11-30"), coverage)).toBe(days);
  });

  it.each([
    ["one day short", "2026-11-25", "2026-11-30"],
    ["the right length, ending early", "2026-11-23", "2026-11-29"],
  ])("finds none for a range %s", (_name, from, to) => {
    expect(detectPreset(dateRange(from, to), coverage)).toBeNull();
  });
});

describe("validateRangeDraft", () => {
  it.each([
    ["2025-12-01", "2026-11-30"],
    ["2026-03-05", "2026-03-05"],
  ])("accepts %s to %s, both ends included", (from, to) => {
    expect(validateRangeDraft({ from, to }, coverage)).toEqual({
      ok: true,
      value: { from, to },
    });
  });

  it.each([
    ["no start", "", "2026-03-05", "incomplete"],
    ["no end", "2026-03-05", "", "incomplete"],
    ["an impossible date", "2026-02-30", "2026-03-05", "invalid"],
    ["a reversed range", "2026-03-06", "2026-03-05", "reversed"],
    ["a day before coverage", "2025-11-30", "2025-12-05", "out-of-coverage"],
    ["a day after coverage", "2026-11-30", "2026-12-01", "out-of-coverage"],
  ])("rejects %s", (_name, from, to, problem) => {
    expect(validateRangeDraft({ from, to }, coverage)).toEqual({
      ok: false,
      error: problem,
    });
  });
});
