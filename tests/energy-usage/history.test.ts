import { describe, expect, it } from "vitest";
import { buildTimeline } from "@/features/energy-usage/domain/calculations/timeline";
import {
  filterDays,
  nextSort,
  paginate,
  sortDays,
} from "@/features/energy-usage/presentation/history";
import { dateRange } from "@/lib/dates/date-range";
import { readingsFrom } from "../support/builders";

// 1 to 6 January: 5, a gap, a recorded zero, 8 estimated, a gap, 5.
const days = buildTimeline(
  dateRange("2026-01-01", "2026-01-06"),
  readingsFrom("2026-01-01", [
    5,
    "missing",
    0,
    { estimatedKwh: 8 },
    "missing",
    5,
  ]),
);

const dayNumbers = (list: readonly { date: string }[]) =>
  list.map((day) => Number(day.date.slice(-2)));

describe("filterDays", () => {
  it.each([
    ["all", [1, 2, 3, 4, 5, 6]],
    ["measured", [1, 3, 6]],
    ["estimated", [4]],
    ["missing", [2, 5]],
  ] as const)("keeps the %s readings", (filter, expected) => {
    expect(dayNumbers(filterDays(days, filter))).toEqual(expected);
  });
});

describe("sortDays", () => {
  it.each([
    ["date", "ascending", [1, 2, 3, 4, 5, 6]],
    ["date", "descending", [6, 5, 4, 3, 2, 1]],
    // Gaps come last both ways. Zero is a value. Ties stay in date order.
    ["consumption", "ascending", [3, 1, 6, 4, 2, 5]],
    ["consumption", "descending", [4, 1, 6, 3, 2, 5]],
  ] as const)("orders by %s, %s", (key, direction, expected) => {
    expect(dayNumbers(sortDays(days, { key, direction }))).toEqual(expected);
  });

  it("leaves its input alone", () => {
    sortDays(days, { key: "consumption", direction: "descending" });
    expect(dayNumbers(days)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("nextSort", () => {
  it("flips the active column and starts a new one high to low", () => {
    const byDate = { key: "date", direction: "descending" } as const;
    expect(nextSort(byDate, "date").direction).toBe("ascending");
    expect(nextSort(byDate, "consumption")).toEqual({
      key: "consumption",
      direction: "descending",
    });
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 31 }, (_, index) => index + 1);

  it.each([
    [1, 1, 15, 1, 15],
    [3, 3, 1, 31, 31],
    [9, 3, 1, 31, 31],
    [0, 1, 15, 1, 15],
  ])(
    "gives page %i as page %i with %i items",
    (asked, page, count, first, last) => {
      const result = paginate(items, asked, 15);
      expect(result).toMatchObject({
        page,
        pageCount: 3,
        first,
        last,
        total: 31,
      });
      expect(result.items).toHaveLength(count);
    },
  );

  it("has one empty page when nothing matches", () => {
    expect(paginate([], 4, 15)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
      first: 0,
      last: 0,
      total: 0,
    });
  });
});
