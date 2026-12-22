"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  [
    "group/card relative overflow-hidden rounded-lg border transition-[border-color,box-shadow] duration-200",
    "shadow-[var(--surface-highlight),var(--shadow-sm)]",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-surface border-hairline",
        elevated: "bg-elevated border-hairline shadow-[var(--surface-highlight),var(--shadow-md)]",
        subtle: "bg-subtle border-hairline shadow-none",
        interactive:
          "bg-surface border-hairline hover:border-border-strong hover:shadow-[var(--surface-highlight),var(--shadow-md)]",
        accent: "bg-accent-soft border-accent-border shadow-none",
      },
      padding: {
        none: "",
        compact: "p-4",
        default: "p-5",
      },
    },
    defaultVariants: {
      variant: "default",
      padding: "none",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {
  spotlight?: boolean;
}

/**
 * Hairline card with inner top highlight and optional cursor-following spotlight glow.
 */
function Card({
  className,
  variant,
  padding,
  spotlight = true,
  onMouseMove,
  children,
  ...props
}: CardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = React.useRef<HTMLDivElement>(null);

  const handleMouseMove = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (spotlight && !prefersReducedMotion && cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        cardRef.current.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
        cardRef.current.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      }
      onMouseMove?.(event);
    },
    [spotlight, prefersReducedMotion, onMouseMove]
  );

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={cn(cardVariants({ variant, padding }), className)}
      {...props}
    >
      {spotlight && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          style={{
            background:
              "radial-gradient(280px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(16, 185, 129, 0.075), transparent 65%)",
          }}
        />
      )}
      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </div>
  );
}

function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-3", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("type-h3 text-foreground", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("type-body-sm text-muted", className)} {...props} />;
}

function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex-1 p-5 pt-0", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-hairline flex items-center justify-between gap-3 border-t px-5 py-3.5",
        className
      )}
      {...props}
    />
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
