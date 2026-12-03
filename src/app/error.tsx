"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState
        icon={AlertTriangle}
        title="Something went wrong loading this view"
        description={error.message || "An unexpected client or server error occurred."}
        action={
          <Button type="button" variant="primary" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </Button>
        }
        className="w-full"
      />
    </div>
  );
}
