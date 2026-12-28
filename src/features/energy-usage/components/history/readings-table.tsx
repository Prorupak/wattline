import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react/ssr";
import type { Sort, SortKey } from "../../presentation/history";
import { formatKwh } from "../../presentation/format";
import type { LabelledDay } from "../../presentation/view-model";
import { QualityLabel } from "./quality-label";

export type Sorting = { sort: Sort; onSort: (key: SortKey) => void };

function ColumnHeader({
  label,
  column,
  sorting,
  className,
}: {
  label: string;
  column: SortKey;
  sorting: Sorting | undefined;
  className: string;
}) {
  if (sorting === undefined) {
    return (
      <th scope="col" className={`py-2 font-medium ${className}`}>
        {label}
      </th>
    );
  }
  const active = sorting.sort.key === column;
  const Caret =
    sorting.sort.direction === "ascending" ? CaretUpIcon : CaretDownIcon;
  return (
    <th
      scope="col"
      aria-sort={active ? sorting.sort.direction : undefined}
      className={`font-medium ${className}`}
    >
      <button
        type="button"
        onClick={() => sorting.onSort(column)}
        className="inline-flex min-h-11 items-center gap-1 rounded-control font-medium hover:text-foreground"
      >
        {label}
        <Caret aria-hidden className={`size-3 ${active ? "" : "invisible"}`} />
      </button>
    </th>
  );
}

export function ReadingsTable({
  days,
  caption,
  sorting,
}: {
  days: readonly LabelledDay[];
  caption: string;
  /** Without it the headers are plain text and the order is the caller's. */
  sorting?: Sorting;
}) {
  return (
    <table className="w-full text-body max-[22.5rem]:text-caption">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-border text-left text-caption text-muted-foreground">
          <ColumnHeader
            label="Date"
            column="date"
            sorting={sorting}
            className="pr-3"
          />
          <ColumnHeader
            label="Consumption"
            column="consumption"
            sorting={sorting}
            className="pr-3 text-right"
          />
          <th scope="col" className="py-2 pl-3 font-medium sm:pl-8">
            Reading quality
          </th>
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date} className="border-b border-divider last:border-0">
            <th
              scope="row"
              className="py-2.5 pr-3 text-left font-normal whitespace-nowrap"
            >
              <time dateTime={day.date}>{day.label}</time>
            </th>
            <td className="py-2.5 pr-3 text-right tabular-nums">
              {day.quality === "missing" ? (
                <>
                  <span aria-hidden="true" className="text-muted-foreground">
                    –
                  </span>
                  <span className="sr-only">Not available</span>
                </>
              ) : (
                formatKwh(day.consumptionWh)
              )}
            </td>
            <td className="w-2/5 py-2.5 pl-3 sm:pl-8">
              <QualityLabel quality={day.quality} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
