import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leadingIcon?: React.ReactNode;
  trailingElement?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", error = false, leadingIcon, trailingElement, ...props }, ref) => {
    return (
      <div className="relative flex w-full items-center">
        {leadingIcon && (
          <span
            className="text-muted pointer-events-none absolute left-3 flex items-center"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          aria-invalid={error || undefined}
          className={cn(
            "bg-surface text-foreground placeholder:text-muted flex h-9 w-full rounded-md border px-3 py-1.5 text-[13px] shadow-xs transition-[border-color,box-shadow,background-color] duration-150",
            "file:border-0 file:bg-transparent file:text-xs file:font-medium",
            "disabled:bg-subtle disabled:text-muted disabled:cursor-not-allowed disabled:opacity-65",
            error
              ? "border-danger focus-visible:outline-danger"
              : "border-hairline hover:border-border-strong focus-visible:border-accent focus-visible:outline-accent",
            "focus-visible:shadow-[0_0_0_3px_var(--accent-glow)] focus-visible:outline-1 focus-visible:outline-offset-0",
            leadingIcon && "pl-9",
            trailingElement && "pr-9",
            className
          )}
          {...props}
        />
        {trailingElement && (
          <span className="text-muted absolute right-2.5 flex items-center">{trailingElement}</span>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

function FormField({ id, label, hint, error, required, children, className }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="type-label text-foreground flex items-center gap-1">
        <span>{label}</span>
        {required && (
          <span className="text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-danger-text text-xs" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-muted text-xs">{hint}</p>
      ) : null}
    </div>
  );
}

export { Input, FormField };
