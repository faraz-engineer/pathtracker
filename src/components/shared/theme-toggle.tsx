"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/lib/motion";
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
 * Persistent dark/light/system theme toggle synchronized via next-themes.
 */
export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const hydrated = useIsHydrated();
  const groupId = React.useId();

  if (variant === "segmented") {
    const activeTheme = hydrated ? (theme ?? "dark") : "dark";
    const options = [
      { id: "dark", label: "Dark", icon: Moon },
      { id: "light", label: "Light", icon: Sun },
      { id: "system", label: "System", icon: Monitor },
    ] as const;

    return (
      <div
        role="group"
        aria-label="Color theme"
        className={cn(
          "bg-subtle border-hairline inline-flex items-center gap-0.5 rounded-md border p-1",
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
                "relative inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                isActive ? "text-foreground" : "text-muted hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={`${groupId}-theme-pill`}
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="bg-elevated border-hairline absolute inset-0 rounded-[6px] border shadow-[var(--surface-highlight),var(--shadow-xs)]"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative z-10">{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const isDark = hydrated ? resolvedTheme === "dark" : true;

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
          <Sun className="hidden h-3.5 w-3.5 dark:block" aria-hidden="true" />
          <Moon className="block h-3.5 w-3.5 dark:hidden" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {hydrated ? (isDark ? "Switch to light mode" : "Switch to dark mode") : "Toggle theme"}
      </TooltipContent>
    </Tooltip>
  );
}
