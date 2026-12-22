"use client";

import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap text-[13px] font-medium",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out",
    "hover:-translate-y-px active:translate-y-0 active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-45 disabled:hover:translate-y-0",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "select-none cursor-pointer",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-fg border border-transparent shadow-xs hover:bg-accent-hover",
        secondary:
          "bg-elevated text-foreground border border-hairline shadow-[var(--surface-highlight),var(--shadow-xs)] hover:bg-hover hover:border-border-strong",
        outline:
          "bg-surface text-foreground border border-hairline shadow-xs hover:bg-subtle hover:border-border-strong",
        ghost:
          "bg-transparent text-muted border border-transparent hover:bg-subtle hover:text-foreground",
        danger: "bg-danger text-danger-fg border border-transparent shadow-xs hover:opacity-90",
        "danger-outline": "bg-surface text-danger border border-danger-border hover:bg-danger-soft",
        link: "bg-transparent text-accent-text underline-offset-4 hover:underline hover:translate-y-0 p-0 h-auto",
      },
      size: {
        sm: "h-7 px-2.5 text-xs rounded-[6px]",
        md: "h-8 px-3.5 text-[13px] rounded-md",
        lg: "h-9 px-4 text-sm rounded-md",
        icon: "h-8 w-8 p-0 rounded-md",
        "icon-sm": "h-7 w-7 p-0 rounded-[6px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, loading = false, disabled, children, ...props },
    ref
  ) => {
    const Comp = asChild ? Slot.Root : "button";

    if (asChild) {
      return (
        <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>
          {children}
        </Comp>
      );
    }

    return (
      <Comp
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        {children}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
