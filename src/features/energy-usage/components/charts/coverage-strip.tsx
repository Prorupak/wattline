import type { Timeline } from "../../domain/calculations/timeline";
import type { DayQuality } from "../../presentation/view-model";
import { PLOT_INSET } from "./plot-inset";

const TICKS = {
  measured: "bg-chart-1",
  estimated: "hatch-estimated border border-chart-estimated",
  missing: "border border-dashed border-chart-missing",
} satisfies Record<DayQuality, string>;

const LEGEND = [
  ["measured", "Measured"],
  ["estimated", "Estimated"],
  ["missing", "No reading"],
] as const;

/**
 * One tick per day, grouped under the bar that sums it. The legend and the
 * history table carry the same information as text.
 */
export function CoverageStrip({
  groups,
}: {
  groups: { key: string; days: Timeline }[];
}) {
  return (
    <div className="mt-1.5">
      <div
        aria-hidden="true"
        className="flex h-3"
        style={{ paddingLeft: PLOT_INSET.left, paddingRight: PLOT_INSET.right }}
      >
        {groups.map((group) => (
          <div key={group.key} className="min-w-0 flex-1">
            {/* Percentage margins mirror the chart's gap between bars. */}
            <div className="mx-[9%] flex h-full">
              {group.days.map((day) => (
                <span
                  key={day.date}
                  data-quality={day.quality}
                  className={`min-w-0 flex-1 ${TICKS[day.quality]}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <ul
        aria-label="Reading quality key"
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground"
        style={{ paddingLeft: PLOT_INSET.left }}
      >
        {LEGEND.map(([quality, label]) => (
          <li key={quality} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 ${TICKS[quality]}`} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
