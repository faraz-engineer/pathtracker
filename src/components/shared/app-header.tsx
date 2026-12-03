"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Layers, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CommandPalette } from "@/components/shared/command-palette";

interface AppHeaderProps {
  isDev: boolean;
}

/**
 * Shared top navigation bar with PathTracker mark, active route links,
 * Cmd+K palette trigger, and persistent theme toggle.
 */
export function AppHeader({ isDev }: AppHeaderProps) {
  const pathname = usePathname();
  const [commandOpen, setCommandOpen] = React.useState(false);

  return (
    <>
      <header className="bg-canvas/90 border-hairline sticky top-0 z-40 border-b backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="group focus-visible:outline-accent flex items-center gap-2.5 rounded-md"
            >
              <span className="bg-accent text-accent-fg flex h-8 w-8 items-center justify-center rounded-md shadow-xs transition-transform duration-150 group-hover:scale-[1.03]">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="flex items-baseline gap-2">
                <span className="text-foreground text-sm font-semibold tracking-tight">
                  PathTracker
                </span>
                <span className="type-mono-num text-muted hidden text-[11px] sm:inline">
                  2026–2028
                </span>
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/"
                className={cn(
                  "rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors",
                  pathname === "/"
                    ? "bg-subtle text-foreground"
                    : "text-muted hover:text-foreground hover:bg-subtle/60"
                )}
              >
                Overview
              </Link>
              {isDev && (
                <Link
                  href="/design-system"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors",
                    pathname === "/design-system"
                      ? "bg-subtle text-foreground"
                      : "text-muted hover:text-foreground hover:bg-subtle/60"
                  )}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Design System</span>
                  <Badge variant="accent" className="ml-0.5 px-1.5 py-0 text-[10px]">
                    DEV
                  </Badge>
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="text-muted hover:text-foreground gap-2 px-2.5"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="bg-subtle border-hairline type-mono-num hidden rounded-[4px] border px-1.5 py-0.5 text-[10px] sm:inline-block">
                Cmd+K
              </kbd>
            </Button>
            <ThemeToggle variant="icon" />
          </div>
        </div>
      </header>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        showDesignSystemLink={isDev}
      />
    </>
  );
}
