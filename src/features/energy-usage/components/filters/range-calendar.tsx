"use client";

import { DayPicker } from "react-day-picker";
import { enGB } from "react-day-picker/locale";
import { isoDateSchema } from "@/lib/dates/iso-date";
import type { DateRange } from "@/lib/dates/date-range";
import type { RangeInput } from "@/lib/dates/range-selection";
import { fromCalendarDate, toCalendarDate } from "./calendar-date";

const CELL = "size-11 p-0 text-center text-body tabular-nums sm:size-10";

/** Every element is styled here. The library's stylesheet is not loaded. */
const CLASS_NAMES = {
  root: "w-fit",
  months: "relative",
  month_caption:
    "flex h-10 items-center justify-center text-body font-semibold",
  nav: "absolute inset-x-0 top-0 flex justify-between",
  button_previous:
    "inline-flex size-10 items-center justify-center rounded-control hover:bg-hover aria-disabled:opacity-30",
  button_next:
    "inline-flex size-10 items-center justify-center rounded-control hover:bg-hover aria-disabled:opacity-30",
  chevron: "size-4 fill-current",
  month_grid: "border-collapse",
  weekday: "h-8 text-caption font-medium text-muted-foreground",
  day: CELL,
  day_button:
    "size-full rounded-control enabled:hover:outline enabled:hover:outline-border",
  disabled: "text-muted-foreground opacity-40",
  outside: "invisible",
  selected: "font-semibold",
  range_start: "bg-primary text-primary-foreground rounded-l-control",
  range_middle: "bg-active",
  range_end: "bg-primary text-primary-foreground rounded-r-control",
  today: "",
};

export function RangeCalendar({
  draft,
  coverage,
  month,
  onMonthChange,
  onPick,
}: {
  draft: RangeInput;
  coverage: DateRange;
  month: Date;
  onMonthChange: (month: Date) => void;
  onPick: (date: string) => void;
}) {
  const date = (value: string) => {
    const parsed = isoDateSchema.safeParse(value);
    return parsed.success ? toCalendarDate(parsed.data) : undefined;
  };
  const from = date(draft.from);
  const to = date(draft.to);
  const first = toCalendarDate(coverage.from);
  const last = toCalendarDate(coverage.to);

  return (
    <DayPicker
      mode="range"
      locale={enGB}
      // A reversed draft highlights nothing rather than a range it is not.
      selected={{ from, to: from && to && to >= from ? to : undefined }}
      onSelect={(_, day) => onPick(fromCalendarDate(day))}
      month={month}
      onMonthChange={onMonthChange}
      startMonth={first}
      endMonth={last}
      today={last}
      disabled={[{ before: first }, { after: last }]}
      classNames={CLASS_NAMES}
    />
  );
}
