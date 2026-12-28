import type { Timeline } from "../../domain/calculations/timeline";
import type { DayQuality } from "../../presentation/view-model";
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
                  className={`min-w-0 flex-1 ${group.days.length > 1 ? "border-y" : "border"} ${TICKS[day.quality]}`}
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
