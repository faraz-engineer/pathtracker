import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  size?: "compact" | "default";
  className?: string;
}

/**
 * Calm, hairline-framed empty state with an icon badge, concise editorial copy,
 * and optional primary/secondary actions.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  size = "default",
  className,
}: EmptyStateProps) {
  const isCompact = size === "compact";

  return (
    <div
      className={cn(
        "bg-surface border-hairline flex flex-col items-center justify-center rounded-lg border border-dashed text-center",
        isCompact ? "px-6 py-8" : "px-8 py-14",
        className
      )}
    >
      <div
        className={cn(
          "bg-subtle border-hairline text-muted mb-4 flex items-center justify-center rounded-md border",
          isCompact ? "h-10 w-10" : "h-12 w-12"
        )}
      >
        <Icon className={cn(isCompact ? "h-4 w-4" : "h-5 w-5")} aria-hidden="true" />
      </div>
      <h3 className={cn("text-foreground", isCompact ? "type-body-sm font-semibold" : "type-h3")}>
        {title}
      </h3>
      <p className="type-body-sm text-muted mt-1.5 max-w-md">{description}</p>
      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
