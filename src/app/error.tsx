"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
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
    <div className="mx-auto flex w-full max-w-xl px-4 py-20 sm:px-6">
      <EmptyState
        title="Unable to render this view"
        description={error.message || "An unexpected error occurred while loading PathTracker."}
        action={
          <Button type="button" variant="primary" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        }
        className="w-full"
      />
    </div>
  );
}
