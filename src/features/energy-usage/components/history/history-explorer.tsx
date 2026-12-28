"use client";

import {
  CaretLeftIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
} from "@phosphor-icons/react";
import { useId } from "react";
import { secondaryButtonClass } from "@/components/ui/button";
import { toCsv } from "../../presentation/csv";
import {
  filterDays,
  nextSort,
  PAGE_SIZES,
  paginate,
  sortDays,
  type QualityFilter,
  type Sort,
} from "../../presentation/history";
import {
  QUALITY_LABELS,
  type LabelledDay,
} from "../../presentation/view-model";
import { downloadCsv } from "./download-csv";
import { useHistoryPreferences } from "./history-preferences";
import { ReadingsTable } from "./readings-table";

const FILTERS = [
  ["all", "All readings"],
  ["measured", QUALITY_LABELS.measured],
  ["estimated", QUALITY_LABELS.estimated],
  ["missing", QUALITY_LABELS.missing],
] as const satisfies readonly (readonly [QualityFilter, string])[];

const ORDER_NAMES = {
  date: { ascending: "oldest first", descending: "newest first" },
  consumption: {
    ascending: "lowest use first",
    descending: "highest use first",
  },
} satisfies Record<Sort["key"], Record<Sort["direction"], string>>;

const SELECT =
  "h-11 rounded-control border border-border bg-card px-2 text-body text-foreground hover:bg-hover sm:h-10";

export function HistoryExplorer({
  days,
  scope,
  period,
  fileName,
}: {
  days: readonly LabelledDay[];
  /** Changes with the account and range, which sends the table to page one. */
  scope: string;
  period: string;
  fileName: string;
}) {
  const [{ filter, sort, pageSize, paging }, setPreferences] =
    useHistoryPreferences();
  const matching = sortDays(filterDays(days, filter), sort);
  const page = paginate(
    matching,
    paging.scope === scope ? paging.page : 1,
    pageSize,
  );
  const order = ORDER_NAMES[sort.key][sort.direction];
  const noteId = useId();
  const goTo = (number: number) =>
    setPreferences((current) => ({
      ...current,
      paging: { scope, page: number },
    }));
  const firstPage = { scope, page: 1 };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-caption text-muted-foreground">
          Reading quality
          <select
            value={filter}
            onChange={(event) => {
              const chosen = FILTERS.find(
                ([value]) => value === event.target.value,
              );
              if (chosen === undefined) return;
              setPreferences((current) => ({
                ...current,
                filter: chosen[0],
                paging: firstPage,
              }));
            }}
            className={SELECT}
          >
            {FILTERS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-caption text-muted-foreground">
          Rows per page
          <select
            value={pageSize}
            onChange={(event) => {
              const chosen = PAGE_SIZES.find(
                (size) => String(size) === event.target.value,
              );
              if (chosen === undefined) return;
              setPreferences((current) => ({
                ...current,
                pageSize: chosen,
                paging: firstPage,
              }));
            }}
            className={SELECT}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={page.total === 0}
          onClick={() => downloadCsv(fileName, toCsv(matching))}
          aria-describedby={noteId}
          className={`${secondaryButtonClass} h-11! sm:ml-auto sm:h-10!`}
        >
          <DownloadSimpleIcon aria-hidden className="size-4" />
          Download CSV
        </button>
      </div>
      <p id={noteId} className="mb-3 text-caption text-muted-foreground">
        The file holds every matching row, not just this page. All data is
        fictional.
      </p>

      <p aria-live="polite" className="text-caption text-muted-foreground">
        <span>
          {page.total === 1
            ? "1 reading matches"
            : `${page.total} readings match`}
        </span>
        <span className="sr-only">, sorted {order}</span>
      </p>

      {page.total === 0 ? (
        <p className="py-6 text-body text-secondary-foreground">
          No days in this period have that reading quality. Choose another
          filter.
        </p>
      ) : (
        <ReadingsTable
          days={page.items}
          caption={`Daily readings from ${period}, ${order}`}
          sorting={{
            sort,
            onSort: (key) =>
              setPreferences((current) => ({
                ...current,
                sort: nextSort(current.sort, key),
                paging: firstPage,
              })),
          }}
        />
      )}

      <nav
        aria-label="Pages of readings"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 text-body"
      >
        <p className="text-muted-foreground tabular-nums">
          {`${page.first}–${page.last} of ${page.total}`}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page.page === 1}
            onClick={() => goTo(page.page - 1)}
            className={`${secondaryButtonClass} h-11! w-11 px-0!`}
          >
            <CaretLeftIcon aria-hidden className="size-4" />
          </button>
          <p className="tabular-nums">
            {`Page ${page.page} of ${page.pageCount}`}
          </p>
          <button
            type="button"
            aria-label="Next page"
            disabled={page.page === page.pageCount}
            onClick={() => goTo(page.page + 1)}
            className={`${secondaryButtonClass} h-11! w-11 px-0!`}
          >
            <CaretRightIcon aria-hidden className="size-4" />
          </button>
        </div>
      </nav>
    </div>
  );
}
