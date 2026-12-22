import * as React from "react";
import { cn } from "@/lib/utils";

type SkeletonProps = React.HTMLAttributes<HTMLDivElement>;

function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("pt-skeleton-shimmer border-hairline/40 rounded-md border", className)}
      {...props}
    />
  );
}

function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn("h-3.5", index === lines - 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  );
}

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pt-surface-card flex flex-col gap-4 p-5", className)}>
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-5 w-14 rounded-[6px]" />
      </div>
      <Skeleton className="h-9 w-24" />
      <SkeletonText lines={2} />
    </div>
  );
}

function SkeletonTable({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pt-surface-card overflow-hidden", className)}>
      <div className="border-hairline flex items-center justify-between border-b px-5 py-3">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-6 w-20 rounded-[6px]" />
      </div>
      <div className="divide-y divide-[var(--border-hairline)]">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-3.5 w-40" />
            </div>
            <Skeleton className="h-5 w-20 rounded-[6px]" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonCard, SkeletonTable };
