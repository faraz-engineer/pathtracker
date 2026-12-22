"use client";

import * as React from "react";
import NumberFlow, { useCanAnimate } from "@number-flow/react";
import { useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  font?: "mono" | "serif";
  className?: string;
  animateOnView?: boolean;
}

/**
 * Tabular-nums animated readout powered by @number-flow/react.
 * Counts up from 0 on first view when animateOnView is enabled.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  font = "mono",
  className,
  animateOnView = true,
}: AnimatedNumberProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.05 });
  const prefersReducedMotion = useReducedMotion();
  const canAnimate = useCanAnimate({ respectMotionPreference: true });

  const targetValue = prefersReducedMotion || !animateOnView ? value : inView ? value : 0;

  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-baseline tabular-nums",
        font === "serif" ? "font-serif" : "font-mono",
        className
      )}
    >
      {canAnimate ? (
        <NumberFlow
          value={targetValue}
          locales="en-US"
          prefix={prefix}
          suffix={suffix}
          respectMotionPreference
          format={{
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          }}
        />
      ) : (
        <span>
          {prefix}
          {value.toLocaleString("en-US", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })}
          {suffix}
        </span>
      )}
    </span>
  );
}
