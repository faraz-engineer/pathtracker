import * as React from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  overline?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Consistent editorial/product section header with optional overline,
 * subtitle, and right-aligned utility action.
 */
export function SectionHeader({
  overline,
  title,
  description,
  action,
  size = "md",
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="flex flex-col gap-1">
        {overline && <span className="type-overline text-accent-text">{overline}</span>}
        <h2 className={cn("text-foreground", size === "sm" ? "type-h3" : "type-h2")}>{title}</h2>
        {description && <p className="type-body-sm text-muted max-w-2xl">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
