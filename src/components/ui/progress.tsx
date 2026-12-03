"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TRANSITION_SLOW } from "@/lib/motion";

type ProgressTone = "accent" | "success" | "warning" | "danger";

const toneFillClass: Record<ProgressTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const toneStrokeColor: Record<ProgressTone, string> = {
  accent: "var(--accent)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

export interface ProgressProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label?: string;
  showValue?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Animated linear progress bar with optional label and tabular-nums readout.
 */
export function Progress({
  value,
  max = 100,
  tone = "accent",
  label,
  showValue = false,
  size = "md",
  className,
}: ProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeMax = max <= 0 ? 100 : max;
  const clampedPct = Math.min(100, Math.max(0, (value / safeMax) * 100));

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label ? <span className="text-secondary font-medium">{label}</span> : <span />}
          {showValue && (
            <span className="type-mono-num text-foreground font-medium">
              {Math.round(clampedPct)}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(value)}
        aria-label={label ?? "Progress"}
        className={cn(
          "bg-subtle border-hairline w-full overflow-hidden rounded-full border",
          size === "sm" ? "h-1.5" : "h-2.5"
        )}
      >
        <motion.div
          className={cn("h-full rounded-full", toneFillClass[tone])}
          initial={prefersReducedMotion ? false : { width: 0 }}
          animate={{ width: `${clampedPct}%` }}
          transition={prefersReducedMotion ? { duration: 0 } : TRANSITION_SLOW}
        />
      </div>
    </div>
  );
}

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: ProgressTone;
  label?: string;
  sublabel?: string;
  className?: string;
}

/**
 * Animated circular SVG progress ring with JetBrains Mono percentage readout.
 */
export function ProgressRing({
  value,
  max = 100,
  size = 88,
  strokeWidth = 7,
  tone = "accent",
  label,
  sublabel,
  className,
}: ProgressRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeMax = max <= 0 ? 100 : max;
  const clampedPct = Math.min(100, Math.max(0, (value / safeMax) * 100));

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clampedPct / 100) * circumference;

  return (
    <div className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(value)}
        aria-label={label ?? "Readiness progress"}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={toneStrokeColor[tone]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={prefersReducedMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={prefersReducedMotion ? { duration: 0 } : TRANSITION_SLOW}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="type-mono-num text-foreground text-base font-semibold">
            {Math.round(clampedPct)}%
          </span>
          {sublabel && <span className="text-muted text-[10px] font-medium">{sublabel}</span>}
        </div>
      </div>
      {label && <span className="text-secondary text-xs font-medium">{label}</span>}
    </div>
  );
}
