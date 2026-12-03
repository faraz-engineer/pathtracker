import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design System",
  description: "Development-only PathTracker component library and design token gallery.",
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <DesignSystemShowcase />;
}
