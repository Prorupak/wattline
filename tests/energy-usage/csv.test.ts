import { describe, expect, it } from "vitest";
import { buildTimeline } from "@/features/energy-usage/domain/calculations/timeline";
import {
  csvFileName,
  csvText,
  toCsv,
} from "@/features/energy-usage/presentation/csv";
import { sortDays } from "@/features/energy-usage/presentation/history";
import { dateRange } from "@/lib/dates/date-range";
import { readingsFrom } from "../support/builders";

const days = buildTimeline(
  dateRange("2026-01-01", "2026-01-04"),
  readingsFrom("2026-01-01", [1234.567, "missing", 0, { estimatedKwh: 8.5 }]),
);

describe("toCsv", () => {
  it("writes a header and one row per day, with a gap apart from a zero", () => {
    expect(toCsv(days)).toBe(
      "Date,Consumption (kWh),Reading quality\r\n" +
        "2026-01-01,1234.567,Measured\r\n" +
        "2026-01-02,,No reading\r\n" +
        "2026-01-03,0,Measured\r\n" +
        "2026-01-04,8.5,Estimated\r\n",
    );
  });

  it("keeps the order it is given", () => {
    const sorted = sortDays(days, {
      key: "consumption",
      direction: "ascending",
    });
    expect(
      toCsv(sorted)
        .split("\r\n")
        .slice(1, -1)
        .map((row) => row.slice(0, 10)),
    ).toEqual(["2026-01-03", "2026-01-04", "2026-01-01", "2026-01-02"]);
  });
});

describe("csvText", () => {
  it.each([
    ["plain", "plain"],
    ["a,b", '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ["two\nlines", '"two\nlines"'],
    ["=1+1", "'=1+1"],
    ["+44", "'+44"],
    ["-2", "'-2"],
    ["@cmd", "'@cmd"],
    ["\t=1", "'\t=1"],
    ['=HYPERLINK("x")', `"'=HYPERLINK(""x"")"`],
  ])("writes %j safely", (input, expected) => {
    expect(csvText(input)).toBe(expected);
  });
});

describe("csvFileName", () => {
  it("names the demo, the account reference and the range", () => {
    expect(
      csvFileName("WL-R-100201", dateRange("2026-03-01", "2026-03-31")),
    ).toBe("wattline-demo-WL-R-100201-2026-03-01_2026-03-31.csv");
  });

  it("drops characters a file name cannot hold", () => {
    expect(csvFileName("a/b c", dateRange("2026-03-01", "2026-03-01"))).toBe(
      "wattline-demo-a-b-c-2026-03-01_2026-03-01.csv",
    );
  });
});
