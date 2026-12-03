"use client";

import * as React from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_EDITORIAL } from "@/lib/motion";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

/**
 * Smoothly interpolates numeric values using JetBrains Mono tabular numerals.
 * Respects prefers-reduced-motion by rendering the target value directly.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 0.4,
  className,
}: AnimatedNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const motionValue = useMotionValue(value);
  const [animatedDisplay, setAnimatedDisplay] = React.useState<string>(() =>
    formatNumericValue(value, decimals)
  );

  React.useEffect(() => {
    if (prefersReducedMotion) {
      motionValue.set(value);
      return;
    }

    const controls = animate(motionValue, value, {
      duration,
      ease: EASE_EDITORIAL,
      onUpdate: (latest) => {
        setAnimatedDisplay(formatNumericValue(latest, decimals));
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, decimals, duration, motionValue, prefersReducedMotion]);

  const renderedValue = prefersReducedMotion
    ? formatNumericValue(value, decimals)
    : animatedDisplay;

  return (
    <span className={cn("type-mono-num", className)}>
      {prefix}
      {renderedValue}
      {suffix}
    </span>
  );
}

function formatNumericValue(num: number, decimals: number): string {
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
