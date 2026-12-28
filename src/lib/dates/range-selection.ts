import { z } from "zod";
import { err, ok, type Result } from "@/lib/result";
import {
  containsRange,
  dateRange,
  dateRangeSchema,
  type DateRange,
} from "./date-range";
import { addDays, isoDateSchema } from "./iso-date";

export const PRESET_DAYS = [7, 30, 90, 365] as const;

export type PresetDays = (typeof PRESET_DAYS)[number];

export const rangeSelectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("preset"), days: z.literal(PRESET_DAYS) }),
  z.object({ kind: z.literal("custom"), range: dateRangeSchema }),
]);

export type RangeSelection = z.infer<typeof rangeSelectionSchema>;

export type OutOfCoverage = {
  kind: "out-of-coverage";
  requested: DateRange;
  coverage: DateRange;
};

function requestedRange(
  selection: RangeSelection,
  coverage: DateRange,
): DateRange {
  switch (selection.kind) {
    case "preset":
      return dateRange(addDays(coverage.to, 1 - selection.days), coverage.to);
    case "custom":
      return selection.range;
  }
}

export function resolveSelection(
  selection: RangeSelection,
  coverage: DateRange,
): Result<DateRange, OutOfCoverage> {
  const requested = requestedRange(selection, coverage);
  return containsRange(coverage, requested)
    ? ok(requested)
    : err({ kind: "out-of-coverage", requested, coverage });
}

/** The preset that names this range, counted back from the end of coverage. */
export function detectPreset(
  range: DateRange,
  coverage: DateRange,
): PresetDays | null {
  if (range.to !== coverage.to) return null;
  return (
    PRESET_DAYS.find((days) => range.from === addDays(coverage.to, 1 - days)) ??
    null
  );
}

export type RangeInput = { from: string; to: string };

export type RangeInputProblem = "incomplete" | "invalid" | "reversed";

export type RangeProblem = RangeInputProblem | "out-of-coverage";

/** Reads two typed dates. An absent date is an empty string. */
export function parseRange({
  from,
  to,
}: RangeInput): Result<DateRange, RangeInputProblem> {
  if (from === "" || to === "") return err("incomplete");
  const dates = [from, to].map((date) => isoDateSchema.safeParse(date));
  if (dates.some((date) => !date.success)) return err("invalid");
  const range = dateRangeSchema.safeParse({ from, to });
  return range.success ? ok(range.data) : err("reversed");
}

/** A range a person asked for. It is rejected, never trimmed to fit. */
export function validateRangeDraft(
  draft: RangeInput,
  coverage: DateRange,
): Result<DateRange, RangeProblem> {
  const range = parseRange(draft);
  if (!range.ok) return range;
  return containsRange(coverage, range.value) ? range : err("out-of-coverage");
}
