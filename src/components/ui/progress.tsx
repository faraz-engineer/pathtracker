"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TRANSITION_PROGRESS } from "@/lib/motion";
import { AnimatedNumber } from "@/components/shared/animated-number";

type ProgressTone = "accent" | "warning" | "danger" | "info";

const toneFillClass: Record<ProgressTone, string> = {
  accent: "bg-accent",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

const toneStrokeColor: Record<ProgressTone, string> = {
  accent: "var(--accent)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  info: "var(--info)",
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
 * Animated linear progress bar filling from 0 on first view.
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
            <AnimatedNumber
              value={Math.round(clampedPct)}
              suffix="%"
              className="text-foreground text-xs font-medium"
            />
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
          size === "sm" ? "h-1.5" : "h-2"
        )}
      >
        <motion.div
          className={cn("h-full rounded-full", toneFillClass[tone])}
          initial={prefersReducedMotion ? false : { width: 0 }}
          whileInView={{ width: `${clampedPct}%` }}
          viewport={{ once: true, amount: 0.05 }}
          transition={prefersReducedMotion ? { duration: 0 } : TRANSITION_PROGRESS}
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
 * Animated circular SVG progress ring counting from 0 on first view.
 */
export function ProgressRing({
  value,
  max = 100,
  size = 88,
  strokeWidth = 6,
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
            whileInView={{ strokeDashoffset: targetOffset }}
            viewport={{ once: true, amount: 0.05 }}
            transition={prefersReducedMotion ? { duration: 0 } : TRANSITION_PROGRESS}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatedNumber
            value={Math.round(clampedPct)}
            suffix="%"
            className="text-foreground text-[15px] font-semibold"
          />
          {sublabel && <span className="text-muted text-[10px] font-medium">{sublabel}</span>}
        </div>
      </div>
      {label && <span className="text-secondary text-xs font-medium">{label}</span>}
    </div>
  );
}
