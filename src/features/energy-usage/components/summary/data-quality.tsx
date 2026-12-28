import { Panel } from "@/components/ui/panel";
import type { UsageSummary } from "../../domain/calculations/summary";

/** Rounds down, so that a period with a gap never reads as 100%. */
function formatCoverage(availableDays: number, expectedDays: number): string {
  return `${Math.floor((availableDays * 1000) / expectedDays) / 10}%`;
}

export function DataQuality({ summary }: { summary: UsageSummary }) {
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
    </Panel>
  );
}
