import { dateRange } from "@/lib/dates/date-range";
import type { UsageEvent, UsageProfile } from "../generators/readings";

const day = (date: string) => dateRange(date, date);

export const residentialProfile: UsageProfile = {
  seed: 20_251_201,
  weekdayKwh: 10,
  weekendFactor: 1.15,
  monthFactors: [
    1.2, 1.15, 1.05, 0.95, 0.88, 0.85, 0.85, 0.86, 0.92, 1, 1.1, 1.18,
  ],
  maxDailyVariation: 0.08,
};

export const residentialEvents: readonly UsageEvent[] = [
  {
    kind: "scaled",
    factor: 1.8,
    range: day("2025-12-25"),
    note: "Christmas guests",
  },
  { kind: "missing", range: day("2026-01-14"), note: "Lost transmission" },
  {
    kind: "estimated",
    range: dateRange("2026-01-15", "2026-01-16"),
    note: "Estimated until the meter reported again",
  },
  {
    kind: "scaled",
    factor: 1.7,
    range: day("2026-02-07"),
    note: "Portable heaters during a cold snap",
  },
  {
    kind: "missing",
    range: dateRange("2026-03-09", "2026-03-18"),
    note: "Ten-day meter outage",
  },
  { kind: "missing", range: day("2026-05-22"), note: "Lost transmission" },
  {
    kind: "estimated",
    range: dateRange("2026-06-20", "2026-06-21"),
    note: "Delayed readings",
  },
  {
    kind: "zero",
    range: day("2026-07-09"),
    note: "Supply isolated for rewiring",
  },
  {
    kind: "scaled",
    factor: 0.35,
    range: dateRange("2026-08-10", "2026-08-21"),
    note: "Household on holiday",
  },
  { kind: "estimated", range: day("2026-09-14"), note: "Delayed reading" },
  { kind: "missing", range: day("2026-10-07"), note: "Lost transmission" },
  {
    kind: "scaled",
    factor: 1.8,
    range: day("2026-10-24"),
    note: "Family gathering",
  },
  { kind: "missing", range: day("2026-11-11"), note: "Lost transmission" },
  {
    kind: "estimated",
    range: dateRange("2026-11-12", "2026-11-13"),
    note: "Estimated until the meter reported again",
  },
];

export const commercialProfile: UsageProfile = {
  seed: 20_261_130,
  weekdayKwh: 200,
  weekendFactor: 0.22,
  monthFactors: [
    1.1, 1.08, 1, 0.95, 0.96, 1.05, 1.12, 1.1, 1, 0.98, 1.04, 1.06,
  ],
  maxDailyVariation: 0.06,
};

const bankHoliday = (date: string): UsageEvent => ({
  kind: "scaled",
  factor: 0.22,
  range: day(date),
  note: "Closed for a bank holiday",
});

export const commercialEvents: readonly UsageEvent[] = [
  bankHoliday("2025-12-25"),
  bankHoliday("2025-12-26"),
  bankHoliday("2026-01-01"),
  {
    kind: "scaled",
    factor: 1.55,
    range: day("2026-01-20"),
    note: "Heating plant fault",
  },
  { kind: "missing", range: day("2026-02-17"), note: "Lost transmission" },
  bankHoliday("2026-04-03"),
  bankHoliday("2026-04-06"),
  { kind: "missing", range: day("2026-04-21"), note: "Lost transmission" },
  {
    kind: "estimated",
    range: dateRange("2026-04-22", "2026-04-23"),
    note: "Estimated until the meter reported again",
  },
  bankHoliday("2026-05-04"),
  bankHoliday("2026-05-25"),
  {
    kind: "missing",
    range: dateRange("2026-06-08", "2026-06-14"),
    note: "Seven-day meter outage",
  },
  {
    kind: "scaled",
    factor: 1.6,
    range: day("2026-07-14"),
    note: "Heatwave cooling load",
  },
  {
    kind: "estimated",
    range: dateRange("2026-07-27", "2026-07-28"),
    note: "Delayed readings",
  },
  {
    kind: "zero",
    range: day("2026-08-16"),
    note: "Supply isolated for an electrical inspection",
  },
  bankHoliday("2026-08-31"),
  { kind: "missing", range: day("2026-09-03"), note: "Lost transmission" },
  {
    kind: "scaled",
    factor: 1.5,
    range: day("2026-10-13"),
    note: "Large production run",
  },
  { kind: "missing", range: day("2026-10-29"), note: "Lost transmission" },
  { kind: "estimated", range: day("2026-11-18"), note: "Delayed reading" },
];
