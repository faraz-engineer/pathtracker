"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";

interface ProvidersProps {
  children: React.ReactNode;
}

/**
 * Root client providers wrapping theme management, reduced-motion respect,
 * global tooltips, and toast notifications.
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="pathtracker-theme"
    >
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={220}>
          {children}
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
    </NextThemesProvider>
  );
}
