"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import { useId } from "react";
import type { ChartPoint } from "../../presentation/view-model";
import { BAR_GAP_PERCENT, MAX_BAR_SIZE, PLOT_INSET } from "./plot-inset";

const HATCH_ID = "usage-estimated-hatch";

function isChartPoint(value: unknown): value is ChartPoint {
  return typeof value === "object" && value !== null && "estimated" in value;
}

function UsageBar(props: BarShapeProps) {
  const point: unknown = props.payload;
  if (!isChartPoint(point) || point.kwh === null) return <g />;
  // A recorded zero still draws a mark on the baseline. A gap draws nothing.
  const height = point.kwh === 0 ? 2 : props.height;
  return (
    <Rectangle
      x={props.x}
      y={point.kwh === 0 ? props.y - height : props.y}
      width={props.width}
      height={height}
      radius={[2, 2, 0, 0]}
      fill={point.estimated ? `url(#${HATCH_ID})` : "var(--chart-1)"}
      stroke={point.estimated ? "var(--chart-estimated)" : "none"}
    />
  );
}

function PointTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}) {
  const point = payload?.[0]?.payload;
  // The live region stays mounted, so that each new bar is announced.
  return (
    <div aria-live="polite">
      {!active || !isChartPoint(point) ? null : (
        <div className="rounded-control border border-border bg-card-elevated px-3 py-2">
          <p className="text-caption text-muted-foreground">{point.title}</p>
          <p className="text-body font-semibold tabular-nums">{point.value}</p>
          {point.details.map((line) => (
            <p key={line} className="text-caption text-secondary-foreground">
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function UsageChart({
  points,
  label,
}: {
  points: ChartPoint[];
  label: string;
}) {
  const ticks = new Map<string, string>(
    points.map((point) => [point.key, point.tick]),
  );
  const helpId = useId();
  return (
    <div
      // The first frame is drawn before the container is measured, at a width
      // that can be wider than a phone. The cap is wider than any measured
      // chart. A percentage would not do: Recharts wraps it in an empty box.
      className="h-60 sm:h-72 [&_.recharts-wrapper]:max-w-[calc(100vw-4rem)]"
      role="group"
      aria-label={label}
      aria-describedby={helpId}
    >
      <p id={helpId} className="sr-only">
        With the chart focused, the left and right arrow keys read each bar.
      </p>
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 600, height: 240 }}
      >
        <BarChart
          data={points}
          margin={{ top: 8, right: PLOT_INSET.right, bottom: 0, left: 0 }}
          barCategoryGap={`${BAR_GAP_PERCENT}%`}
          aria-label={label}
        >
          <defs>
            <pattern
              id={HATCH_ID}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="2" height="5" fill="var(--chart-estimated)" />
            </pattern>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          {points
            .filter((point) => point.kwh === null)
            .map((point) => (
              <ReferenceArea
                key={point.key}
                x1={point.key}
                x2={point.key}
                fill="var(--muted)"
                stroke="var(--chart-missing)"
                strokeDasharray="3 3"
              />
            ))}
          <XAxis
            dataKey="key"
            tickFormatter={(key: string) => ticks.get(key) ?? key}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            minTickGap={24}
            // The first and last bars are the ones a range can cut short.
            interval="preserveStartEnd"
          />
          <YAxis
            width={PLOT_INSET.left}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <Tooltip
            content={<PointTooltip />}
            // A bar without data still has something to say.
            filterNull={false}
            cursor={{ fill: "var(--hover)" }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="kwh"
            shape={UsageBar}
            minPointSize={(value) => (value === 0 ? 1 : 0)}
            maxBarSize={MAX_BAR_SIZE}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
