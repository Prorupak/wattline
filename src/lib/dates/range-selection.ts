import { z } from "zod";
import { dateRange, dateRangeSchema, type DateRange } from "./date-range";
import { addDays } from "./iso-date";

export const rangeSelectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("preset"), days: z.literal([7, 30, 90, 365]) }),
  z.object({ kind: z.literal("custom"), range: dateRangeSchema }),
]);

export type RangeSelection = z.infer<typeof rangeSelectionSchema>;

/**
 * Presets count back from the end of the available data, never from the system
 * clock. The result can start before `coverage`. The caller must reject that.
 */
export function resolveSelection(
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
