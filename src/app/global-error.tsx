"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#0A0A0B] px-4 text-[#EDEDEF] antialiased">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#111113] p-6 text-center shadow-lg">
          <p className="font-mono text-[11px] tracking-widest text-[#10B981] uppercase">
            500 · Application Error
          </p>
          <h1 className="mt-2 text-lg font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-sm text-[#8B8B93]">
            {error.message || "An unexpected server or rendering error occurred in PathTracker."}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={reset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-medium text-[#04120B] transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center rounded-lg border border-white/10 bg-[#17171A] px-4 py-2 text-xs font-medium text-[#EDEDEF] transition-colors hover:bg-white/5"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
