import { z } from "zod";
import { err, ok, type Result } from "@/lib/result";
import {
  containsRange,
  dateRange,
  dateRangeSchema,
  type DateRange,
} from "./date-range";
import { addDays } from "./iso-date";

export const rangeSelectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("preset"), days: z.literal([7, 30, 90, 365]) }),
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
