import type { UsageDay } from "../domain/calculations/timeline";
import type { DayQuality } from "./view-model";

export type QualityFilter = "all" | DayQuality;

export type SortKey = "date" | "consumption";

export type Sort = { key: SortKey; direction: "ascending" | "descending" };

export const PAGE_SIZES = [15, 25, 50] as const;

export type PageSize = (typeof PAGE_SIZES)[number];

export function filterDays<T extends UsageDay>(
  days: readonly T[],
  filter: QualityFilter,
): readonly T[] {
  return filter === "all" ? days : days.filter((day) => day.quality === filter);
}

/**
 * A missing reading has no value to rank, so it goes last in both directions.
 * Equal values stay in date order.
 */
export function sortDays<T extends UsageDay>(
  days: readonly T[],
  { key, direction }: Sort,
): T[] {
  const sign = direction === "ascending" ? 1 : -1;
  const byDate = (a: T, b: T) => a.date.localeCompare(b.date);
  return days.toSorted((a, b) => {
    if (key === "date") return sign * byDate(a, b);
    if (a.quality === "missing" || b.quality === "missing") {
      const gaps =
        Number(a.quality === "missing") - Number(b.quality === "missing");
      return gaps || byDate(a, b);
    }
    return sign * (a.consumptionWh - b.consumptionWh) || byDate(a, b);
  });
}

export function nextSort(current: Sort, key: SortKey): Sort {
  if (current.key !== key) return { key, direction: "descending" };
  return {
    key,
    direction: current.direction === "ascending" ? "descending" : "ascending",
  };
}

export type Page<T> = {
  items: readonly T[];
  page: number;
  pageCount: number;
  /** One-based positions of the first and last item, or 0 when empty. */
  first: number;
  last: number;
  total: number;
};

export function paginate<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const clamped = Math.min(Math.max(page, 1), pageCount);
  const start = (clamped - 1) * pageSize;
  const shown = items.slice(start, start + pageSize);
  return {
    items: shown,
    page: clamped,
    pageCount,
    first: total === 0 ? 0 : start + 1,
    last: start + shown.length,
    total,
  };
}
