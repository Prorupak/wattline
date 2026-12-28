"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button";
import type { DateRange } from "@/lib/dates/date-range";
import { isoDateSchema } from "@/lib/dates/iso-date";
import {
  validateRangeDraft,
  type RangeInput,
  type RangeProblem,
} from "@/lib/dates/range-selection";
import { formatDate, formatDateRange } from "../../presentation/format";
import { toCalendarDate } from "./calendar-date";
import { RangeCalendar } from "./range-calendar";

function problemMessage(problem: RangeProblem, coverage: DateRange): string {
  switch (problem) {
    case "incomplete":
      return "Choose both a start date and an end date.";
    case "invalid":
      return "Enter real calendar dates.";
    case "reversed":
      return "The end date must not be before the start date.";
    case "out-of-coverage":
      return `Choose dates from ${formatDateRange(coverage)}.`;
  }
}

function summarize({ from, to }: RangeInput): string {
  const start = isoDateSchema.safeParse(from);
  const end = isoDateSchema.safeParse(to);
  if (!start.success) return "Choose a start date.";
  if (!end.success)
    return `From ${formatDate(start.data)}. Choose an end date.`;
  return `${formatDate(start.data)} to ${formatDate(end.data)}`;
}

/**
 * Picks a custom range. The draft lives here until Apply, and nothing shown on
 * the page changes before then. Mounted only while open.
 */
export function RangeDialog({
  initial,
  coverage,
  onApply,
  onClose,
}: {
  initial: DateRange | null;
  coverage: DateRange;
  onApply: (range: DateRange) => void;
  onClose: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<RangeInput>({
    from: initial?.from ?? "",
    to: initial?.to ?? "",
  });
  const [month, setMonth] = useState(() =>
    toCalendarDate(initial?.to ?? coverage.to),
  );
  const [submitted, setSubmitted] = useState(false);

  // Closing the element, rather than only unmounting it, returns focus to the
  // button that opened it. A hidden route runs this cleanup too.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const result = validateRangeDraft(draft, coverage);
  // An unfinished draft is not an error until it is applied.
  const problem =
    result.ok || (result.error === "incomplete" && !submitted)
      ? null
      : result.error;
  const errorId = `${id}-error`;

  const pick = (date: string) =>
    setDraft(({ from, to }) =>
      from !== "" && to === "" && date >= from
        ? { from, to: date }
        : { from: date, to: "" },
    );

  const field = (name: keyof RangeInput, label: string) => (
    <label className="grid min-w-0 flex-1 gap-1 text-caption text-muted-foreground">
      {label}
      <input
        type="date"
        value={draft[name]}
        min={coverage.from}
        max={coverage.to}
        aria-invalid={problem !== null}
        aria-describedby={problem === null ? undefined : errorId}
        onChange={(event) => {
          const value = event.target.value;
          setDraft((current) => ({ ...current, [name]: value }));
          const parsed = isoDateSchema.safeParse(value);
          if (parsed.success) setMonth(toCalendarDate(parsed.data));
        }}
        className="h-11 w-full min-w-0 rounded-control border border-border bg-card px-2 text-body text-foreground aria-[invalid=true]:border-destructive"
      />
    </label>
  );

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      // Escape. The close event comes later, and a reopen that beat it was lost.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A close event can arrive after the dialog has already reopened.
      onClose={() => dialog.current?.open === false && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-panel border border-border bg-card p-4 text-foreground backdrop:bg-black/50 sm:m-auto sm:w-[22rem] sm:rounded-panel"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (result.ok) onApply(result.value);
        }}
        className="grid gap-4"
      >
        <div>
          <h2 id={id} className="text-section font-semibold">
            Custom date range
          </h2>
          <p className="text-caption text-muted-foreground">
            Data is available from {formatDateRange(coverage)}.
          </p>
        </div>
        <div className="flex gap-3">
          {field("from", "Start date")}
          {field("to", "End date")}
        </div>
        <div className="justify-self-center">
          <RangeCalendar
            draft={draft}
            coverage={coverage}
            month={month}
            onMonthChange={setMonth}
            onPick={pick}
          />
        </div>
        <p aria-live="polite" className="text-body text-secondary-foreground">
          {summarize(draft)}
        </p>
        {problem === null ? null : (
          <p id={errorId} role="alert" className="text-body text-destructive">
            {problemMessage(problem, coverage)}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
          <button type="submit" className={buttonClass}>
            Apply
          </button>
        </div>
      </form>
    </dialog>
  );
}
