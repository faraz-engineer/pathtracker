import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium tracking-tight transition-colors",
  {
    variants: {
      variant: {
        neutral: "bg-subtle text-secondary border-hairline",
        accent: "bg-accent-soft text-accent-soft-fg border-accent-border",
        success: "bg-success-soft text-success-soft-fg border-success-border",
        warning: "bg-warning-soft text-warning-soft-fg border-warning-border",
        danger: "bg-danger-soft text-danger-soft-fg border-danger-border",
        outline: "bg-transparent text-secondary border-border-strong",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

const dotColorMap: Record<NonNullable<VariantProps<typeof badgeVariants>["variant"]>, string> = {
  neutral: "bg-muted",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  outline: "bg-secondary",
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

function Badge({ className, variant = "neutral", dot = false, children, ...props }: BadgeProps) {
  const safeVariant = variant ?? "neutral";
  return (
    <span className={cn(badgeVariants({ variant: safeVariant }), className)} {...props}>
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotColorMap[safeVariant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
