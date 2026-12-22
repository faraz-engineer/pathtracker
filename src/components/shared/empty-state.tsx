import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  size?: "compact" | "default";
  className?: string;
}

/**
 * Minimalist empty state with custom geometric SVG illustration matching the
 * emerald and neutral palette, clear headline, and primary action.
 */
export function EmptyState({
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
      <svg
        width={isCompact ? 56 : 72}
        height={isCompact ? 56 : 72}
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="mb-4"
      >
        <rect
          x="6"
          y="6"
          width="60"
          height="60"
          rx="14"
          stroke="var(--border-hairline)"
          strokeDasharray="3 3"
        />
        <circle cx="36" cy="36" r="20" stroke="var(--border-strong)" strokeWidth="1" />
        <path
          d="M22 44C27 36 33 38 38 28C41 22 46 21 50 22"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="22" cy="44" r="2.5" fill="var(--bg-surface)" stroke="var(--text-muted)" />
        <circle cx="38" cy="28" r="2.5" fill="var(--bg-surface)" stroke="var(--accent)" />
        <circle cx="50" cy="22" r="3" fill="var(--accent)" />
      </svg>

      <h3 className={cn("text-foreground", isCompact ? "type-label font-semibold" : "type-h3")}>
        {title}
      </h3>
      <p className="type-body-sm text-muted mt-1.5 max-w-sm">{description}</p>
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
