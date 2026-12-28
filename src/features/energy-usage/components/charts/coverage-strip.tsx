"use client";

import { useState } from "react";
import type { CoverageGroup, DayQuality } from "../../presentation/view-model";
import { BAR_GAP_PERCENT, MAX_BAR_SIZE, PLOT_INSET } from "./plot-inset";

const TICKS = {
  measured: "bg-chart-1 border-chart-1",
  estimated: "hatch-estimated border-chart-estimated",
  missing: "border-dashed border-chart-missing",
} satisfies Record<DayQuality, string>;

const LEGEND = [
  ["measured", "Measured"],
  ["estimated", "Estimated"],
  ["missing", "No reading"],
] as const;

/**
 * One tick per day, grouped under the bar that sums it. A pointer or a tap
 * names a day. For the keyboard the whole strip is one slider, so a year of
 * days costs a single tab stop.
 */
export function CoverageStrip({ groups }: { groups: CoverageGroup[] }) {
  const days = groups.flatMap((group) => group.days);
  const [chosen, setChosen] = useState<string | null>(null);
  // A new range may not hold the day chosen in the last one.
  const index = days.findIndex((day) => day.date === chosen);
  const current = days[Math.max(index, 0)];
  const choose = (position: number) => setChosen(days[position]?.date ?? null);

  return (
    <div className="mt-1.5">
      <input
        type="range"
        aria-label="Reading quality by day"
        aria-valuetext={current?.label}
        min={0}
        max={days.length - 1}
        value={Math.max(index, 0)}
        onChange={(event) => choose(Number(event.target.value))}
        onFocus={() => choose(Math.max(index, 0))}
        className="peer sr-only"
      />
      <div
        aria-hidden="true"
        className="flex h-6 touch-pan-y py-1.5 peer-focus-visible:outline-2 peer-focus-visible:outline-focus"
        style={{ paddingLeft: PLOT_INSET.left, paddingRight: PLOT_INSET.right }}
      >
        {groups.map((group) => (
          <div key={group.key} className="min-w-0 flex-1">
            {/* Side borders would give a day a minimum width and squeeze out others. */}
            <div
              className="mx-auto flex h-full"
              style={{
                width: `${100 - 2 * BAR_GAP_PERCENT}%`,
                maxWidth: MAX_BAR_SIZE,
              }}
            >
              {group.days.map((day) => (
                <span
                  key={day.date}
                  data-quality={day.quality}
                  onPointerEnter={() => setChosen(day.date)}
                  onPointerDown={() => setChosen(day.date)}
                  className={`min-w-0 flex-1 ${group.days.length > 1 ? "border-y" : "border"} ${TICKS[day.quality]} ${day.date === chosen ? "outline-2 outline-foreground" : ""}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p
        aria-hidden="true"
        className="h-4 text-caption text-secondary-foreground tabular-nums"
        style={{ paddingLeft: PLOT_INSET.left }}
      >
        {index === -1 ? "" : days[index]?.label}
      </p>
      <ul
        aria-label="Reading quality key"
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground"
        style={{ paddingLeft: PLOT_INSET.left }}
      >
        {LEGEND.map(([quality, label]) => (
          <li key={quality} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-3 border ${TICKS[quality]}`}
            />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
