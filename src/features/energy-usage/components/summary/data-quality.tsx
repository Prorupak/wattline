import { Panel } from "@/components/ui/panel";
import type { UsageSummary } from "../../domain/calculations/summary";
import type { Timeline } from "../../domain/calculations/timeline";
import { qualitySpans } from "../../presentation/view-model";

/** Rounds down, so that a period with a gap never reads as 100%. */
function formatCoverage(availableDays: number, expectedDays: number): string {
  return `${Math.floor((availableDays * 1000) / expectedDays) / 10}%`;
}

export function DataQuality({
  summary,
  days,
}: {
  summary: UsageSummary;
  days: Timeline;
}) {
  const spans = [
    ["Days without a reading", qualitySpans(days, "missing")],
    ["Estimated days", qualitySpans(days, "estimated")],
  ] as const;
  const { availableDays, estimatedDays, missingDays, expectedDays } = summary;
  const rows = [
    ["Measured", availableDays - estimatedDays],
    ["Estimated", estimatedDays],
    ["No reading", missingDays],
  ] as const;

  return (
    <Panel title="Data quality">
      <p className="text-figure font-semibold tabular-nums">
        {formatCoverage(availableDays, expectedDays)}
      </p>
      <p className="mb-4 text-body text-muted-foreground">
        {availableDays} of {expectedDays} days have a reading
      </p>
      <dl className="text-body">
        {rows.map(([label, count]) => (
          <div
            key={label}
            className="flex justify-between border-t border-divider py-2"
          >
            <dt>{label}</dt>
            <dd className="tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-caption text-muted-foreground">
        {availableDays === 0
          ? "There are no readings to total."
          : missingDays === 0 && estimatedDays === 0
            ? "Every day in this period was measured."
            : missingDays === 0
              ? "Totals include estimated readings."
              : "Totals are partial. Days without a reading are left out."}
      </p>
      {spans.map(([label, dates]) =>
        dates.length === 0 ? null : (
          <details key={label} className="mt-3 text-body">
            <summary className="cursor-pointer py-1 font-medium">
              {label}
            </summary>
            <ul className="mt-1 text-secondary-foreground tabular-nums">
              {dates.map((date) => (
                <li key={date}>{date}</li>
              ))}
            </ul>
          </details>
        ),
      )}
    </Panel>
  );
}
