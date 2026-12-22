"use client";

import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { AnimatedNumber } from "@/components/shared/animated-number";

type DeltaTone = "accent" | "warning" | "danger" | "info" | "neutral";

export interface StatCardProps {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  delta?: string;
  deltaDirection?: "up" | "down" | "flat";
  deltaTone?: DeltaTone;
  footnote?: string;
  icon?: LucideIcon;
  serifValue?: boolean;
  className?: string;
}

const deltaToneStyles: Record<DeltaTone, string> = {
  accent: "bg-accent-soft text-accent-soft-fg border-accent-border",
  warning: "bg-warning-soft text-warning-soft-fg border-warning-border",
  danger: "bg-danger-soft text-danger-soft-fg border-danger-border",
  info: "bg-info-soft text-info-soft-fg border-info-border",
  neutral: "bg-subtle text-secondary border-hairline",
};

/**
 * Compact KPI stat card with spotlight hover, @number-flow/react count-up,
 * and semantic trend badge.
 */
export function StatCard({
  label,
  value,
  decimals = 0,
  prefix,
  suffix,
  delta,
  deltaDirection = "up",
  deltaTone = "accent",
  footnote,
  icon: Icon,
  serifValue = false,
  className,
}: StatCardProps) {
  const DirectionIcon =
    deltaDirection === "up" ? ArrowUpRight : deltaDirection === "down" ? ArrowDownRight : Minus;

  return (
    <Card variant="interactive" padding="default" className={cn("justify-between", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="type-label text-muted">{label}</span>
        {Icon && (
          <span className="bg-subtle border-hairline text-muted flex h-7 w-7 items-center justify-center rounded-[6px] border">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <AnimatedNumber
          value={value}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          font={serifValue ? "serif" : "mono"}
          className={cn(
            "text-foreground tracking-tight",
            serifValue
              ? "text-[40px] leading-none font-normal"
              : "text-[28px] leading-none font-semibold"
          )}
        />
        {delta && (
          <span
            className={cn(
              "type-mono-num inline-flex shrink-0 items-center gap-0.5 rounded-[6px] border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
              deltaToneStyles[deltaTone]
            )}
          >
            <DirectionIcon className="h-3 w-3" aria-hidden="true" />
            <span>{delta}</span>
          </span>
        )}
      </div>

      {footnote && <p className="type-caption text-muted mt-2.5">{footnote}</p>}
    </Card>
  );
}
