import {
  ArrowDownIcon,
  ArrowUpIcon,
  EqualsIcon,
} from "@phosphor-icons/react/ssr";
import { formatMoney } from "@/lib/currency/money";
import type { PeriodUsage } from "../../domain/calculations/summary";
import type { UsageReport } from "../../services/energy-usage-service";
import {
  formatDate,
  formatKwh,
  formatKwhValue,
  formatUnitRate,
} from "../../presentation/format";
import {
  comparisonDirection,
  describeComparison,
  type ChangeDirection,
} from "../../presentation/view-model";

const DIRECTION_ICONS = {
  higher: ArrowUpIcon,
  lower: ArrowDownIcon,
  unchanged: EqualsIcon,
} satisfies Record<ChangeDirection, typeof ArrowUpIcon>;

type AvailableUsage = Extract<PeriodUsage, { kind: "available" }>;

/** Total and cost lead. Daily average and peak support them. */
export function KeyFigures({
  report: { account, summary },
  usage,
}: {
  report: UsageReport;
  usage: AvailableUsage;
}) {
  const direction = comparisonDirection(summary.comparison);
  const DirectionIcon = direction === null ? null : DIRECTION_ICONS[direction];

  return (
    <section aria-label="Summary for this period">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-[1.4fr_1.4fr_1fr_1fr] lg:gap-x-8">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-body text-muted-foreground">Total consumption</dt>
          <dd className="text-hero font-semibold tabular-nums">
            {formatKwhValue(usage.totalWh)}{" "}
            <span className="text-section font-medium text-muted-foreground">
              kWh
            </span>
          </dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-body text-muted-foreground">Estimated cost</dt>
          <dd className="text-hero font-semibold tabular-nums">
            {formatMoney(usage.estimatedCost)}
          </dd>
          <dd className="text-caption text-muted-foreground">
            Estimate at {formatUnitRate(account.tariff, account.currency)}, not
            a bill
          </dd>
        </div>
        <div className="border-t border-border pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <dt className="text-body text-muted-foreground">Daily average</dt>
          <dd className="text-figure font-semibold tabular-nums">
            {formatKwh(usage.averageDailyWh)}
          </dd>
          <dd className="text-caption text-muted-foreground">
            Over days with readings
          </dd>
        </div>
        <div className="border-t border-border pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <dt className="text-body text-muted-foreground">Peak day</dt>
          <dd className="text-figure font-semibold tabular-nums">
            {formatKwh(usage.peak.consumptionWh)}
          </dd>
          <dd className="text-caption text-muted-foreground">
            {formatDate(usage.peak.date)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 flex items-start gap-2 text-body text-secondary-foreground">
        {/* Neutral on purpose: using less is not good news in every case. */}
        {DirectionIcon === null ? null : (
          <DirectionIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        )}
        {describeComparison(summary.comparison)}
      </p>
    </section>
  );
}
