"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function useIsMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export interface ActivityDatum {
  label: string;
  primary: number;
  secondary?: number;
  highlight?: boolean;
}

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
  unit?: string;
}

function ChartTooltip({ active, payload, label, unit = "hrs" }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="bg-elevated border-hairline rounded-md border px-3 py-2 shadow-[var(--surface-highlight),var(--shadow-md)]">
      <p className="type-overline text-muted mb-1">{label}</p>
      <div className="flex flex-col gap-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "var(--accent)" }}
                aria-hidden="true"
              />
              <span>{entry.name}</span>
            </span>
            <span className="type-mono-num text-foreground font-medium">
              {entry.value ?? 0} {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ActivityAreaChartProps {
  data: readonly ActivityDatum[];
  primaryLabel?: string;
  secondaryLabel?: string;
  unit?: string;
  height?: number;
  className?: string;
}

/**
 * Restyled Recharts area chart with no grid clutter, thin emerald stroke,
 * gradient area fill, and elevated tabular-nums tooltip.
 */
export function ActivityAreaChart({
  data,
  primaryLabel = "BS CS Study",
  secondaryLabel = "FFC Plant",
  unit = "hrs",
  height = 210,
  className,
}: ActivityAreaChartProps) {
  const mounted = useIsMounted();
  const gradientId = React.useId();

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={[...data]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              width={28}
            />
            <Tooltip
              cursor={{ stroke: "var(--border-strong)", strokeWidth: 1, strokeDasharray: "3 3" }}
              content={<ChartTooltip unit={unit} />}
            />
            {data.some((d) => d.secondary !== undefined) && (
              <Area
                type="monotone"
                dataKey="secondary"
                name={secondaryLabel}
                stroke="var(--text-muted)"
                strokeWidth={1.25}
                strokeDasharray="4 4"
                fill="transparent"
                dot={false}
                activeDot={{ r: 3.5, fill: "var(--text-secondary)", strokeWidth: 0 }}
              />
            )}
            <Area
              type="monotone"
              dataKey="primary"
              name={primaryLabel}
              stroke="var(--accent)"
              strokeWidth={1.75}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{
                r: 4,
                fill: "var(--accent)",
                stroke: "var(--bg-surface)",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="bg-subtle/50 h-full w-full rounded-md" aria-hidden="true" />
      )}
    </div>
  );
}

interface ActivityBarChartProps {
  data: readonly ActivityDatum[];
  primaryLabel?: string;
  unit?: string;
  height?: number;
  className?: string;
}

/**
 * Restyled Recharts bar chart with clean subtle bars and emerald active highlight.
 */
export function ActivityBarChart({
  data,
  primaryLabel = "Logged Hours",
  unit = "hrs",
  height = 200,
  className,
}: ActivityBarChartProps) {
  const mounted = useIsMounted();

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...data]} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
              width={28}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-subtle)", opacity: 0.45 }}
              content={<ChartTooltip unit={unit} />}
            />
            <Bar dataKey="primary" name={primaryLabel} radius={[6, 6, 3, 3]} maxBarSize={28}>
              {data.map((entry, idx) => (
                <Cell
                  key={idx}
                  fill={entry.highlight ? "var(--accent)" : "var(--bg-hover)"}
                  stroke={entry.highlight ? "var(--accent)" : "var(--border-hairline)"}
                  strokeWidth={1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="bg-subtle/50 h-full w-full rounded-md" aria-hidden="true" />
      )}
    </div>
  );
}
