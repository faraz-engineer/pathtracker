"use client";

import * as React from "react";
import { Toaster as SonnerToaster, toast } from "sonner";
import { useTheme } from "next-themes";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

/**
 * Global toast container styled with PathTracker elevated surface and hairline tokens.
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-right"
      gap={8}
      icons={{
        success: <CheckCircle2 className="text-accent h-4 w-4" aria-hidden="true" />,
        info: <Info className="text-info h-4 w-4" aria-hidden="true" />,
        warning: <AlertTriangle className="text-warning h-4 w-4" aria-hidden="true" />,
        error: <XCircle className="text-danger h-4 w-4" aria-hidden="true" />,
      }}
      toastOptions={{
        style: {
          background: "var(--bg-elevated)",
          color: "var(--text-primary)",
          border: "1px solid var(--border-hairline)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--surface-highlight), var(--shadow-md)",
          fontFamily: "var(--font-sans)",
          fontSize: "0.8125rem",
        },
      }}
    />
  );
}

export { toast };
