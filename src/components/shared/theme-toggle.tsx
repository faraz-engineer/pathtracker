"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const emptySubscribe = () => () => {};

function useIsHydrated() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface ThemeToggleProps {
  variant?: "icon" | "segmented";
  className?: string;
}

/**
 * Persistent light/dark/system theme toggle synchronized via next-themes.
 * Uses useSyncExternalStore to prevent hydration mismatch and avoid flash on load.
 */
export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const hydrated = useIsHydrated();

  if (variant === "segmented") {
    const activeTheme = hydrated ? (theme ?? "system") : "system";
    const options = [
      { id: "light", label: "Light", icon: Sun },
      { id: "dark", label: "Dark", icon: Moon },
      { id: "system", label: "System", icon: Monitor },
    ] as const;

    return (
      <div
        role="group"
        aria-label="Color theme"
        className={cn(
          "bg-subtle border-hairline inline-flex items-center gap-1 rounded-md border p-1",
          className
        )}
      >
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = hydrated && activeTheme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setTheme(option.id)}
              aria-pressed={isActive}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                isActive
                  ? "bg-surface text-foreground border-hairline border shadow-xs"
                  : "text-muted hover:text-foreground border border-transparent"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const isDark = hydrated && resolvedTheme === "dark";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={
            hydrated ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle color theme"
          }
          className={className}
        >
          <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
          <Moon className="block h-4 w-4 dark:hidden" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {hydrated ? (isDark ? "Switch to light mode" : "Switch to dark mode") : "Toggle theme"}
      </TooltipContent>
    </Tooltip>
  );
}
