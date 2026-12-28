"use client";

import { CalendarBlankIcon } from "@phosphor-icons/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useDashboardNavigation } from "@/components/navigation/dashboard-navigation";
import { dashboardHref } from "@/features/accounts/dashboard-params";
import { containsRange, type DateRange } from "@/lib/dates/date-range";
import {
  detectPreset,
  PRESET_DAYS,
  resolveSelection,
  validateRangeDraft,
} from "@/lib/dates/range-selection";
import { formatDateRange } from "../../presentation/format";
import { RangeDialog } from "./range-dialog";

const SEGMENT =
  "h-11 border-border px-3 text-body font-medium whitespace-nowrap hover:bg-hover aria-pressed:bg-active aria-pressed:shadow-[inset_0_-2px_0_var(--primary)] disabled:cursor-not-allowed disabled:opacity-40 sm:h-9";

export function DateRangeFilter({
  coverage,
  range,
  rangeLabel,
}: {
  coverage: DateRange;
  /** The range on screen, or null when the address does not give a usable one. */
  range: DateRange | null;
  /**
   * The same range in words, written on the server. Formatting it again here
   * would fail hydration wherever Node and the browser word dates differently.
   */
  rangeLabel: string | null;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { pending, navigate } = useDashboardNavigation();
  const current = new URLSearchParams(pending?.query ?? searchParams);
  // The dialog belongs to the selection it was opened on. A draft made from one
  // range must not stay open over another, as after the back button.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  if (openedOn !== null && openedOn !== current.toString()) setOpenedOn(null);
  const isOpen = openedOn !== null;
  // A route that is hidden keeps its state. A dialog should not come back with it.
  useLayoutEffect(() => () => setOpenedOn(null), []);

  // While a choice is loading, the control shows the choice.
  const incoming =
    pending === null
      ? null
      : validateRangeDraft(
          { from: current.get("from") ?? "", to: current.get("to") ?? "" },
          coverage,
        );
  const selected = incoming?.ok ? incoming.value : range;
  const preset = selected === null ? null : detectPreset(selected, coverage);
  const isCustom = selected !== null && preset === null;

  const choose = (applied: DateRange) =>
    navigate(
      dashboardHref(pathname, current, { ...applied }),
      formatDateRange(applied),
    );

  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div
        role="group"
        aria-label="Date range"
        className="grid w-full grid-cols-4 overflow-hidden rounded-control border border-border bg-card sm:flex sm:w-auto"
      >
        {PRESET_DAYS.map((days) => {
          const resolved = resolveSelection({ kind: "preset", days }, coverage);
          return (
            <button
              key={days}
              type="button"
              aria-pressed={preset === days}
              disabled={!resolved.ok}
              onClick={() => resolved.ok && choose(resolved.value)}
              className={`${SEGMENT} border-r last:border-r-0`}
            >
              <span className="sr-only">Last </span>
              {days} days
            </button>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-pressed={isCustom}
          onClick={() => setOpenedOn(current.toString())}
          className={`${SEGMENT} col-span-4 inline-flex items-center justify-center gap-2 border-t sm:border-t-0 sm:border-l`}
        >
          <CalendarBlankIcon aria-hidden className="size-4" />
          Custom
        </button>
      </div>
      {isCustom ? (
        <p className="text-body text-secondary-foreground">
          {incoming?.ok ? formatDateRange(incoming.value) : rangeLabel}
        </p>
      ) : null}
      {isOpen ? (
        <RangeDialog
          initial={
            selected !== null && containsRange(coverage, selected)
              ? selected
              : null
          }
          coverage={coverage}
          onClose={() => setOpenedOn(null)}
          onApply={(applied) => {
            setOpenedOn(null);
            choose(applied);
          }}
        />
      ) : null}
    </div>
  );
}
