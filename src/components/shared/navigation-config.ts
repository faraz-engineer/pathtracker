import {
  Briefcase,
  Building2,
  ClipboardCheck,
  Code2,
  Compass,
  Factory,
  FileText,
  Globe2,
  GraduationCap,
  Map,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export interface NavRouteItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  group: "Core" | "Career" | "Growth" | "System";
}

export const PRIMARY_NAV_ITEMS: readonly NavRouteItem[] = [
  { id: "home", label: "Home", href: "/", icon: Compass, group: "Core" },
  { id: "roadmap", label: "Roadmap", href: "/roadmap", icon: Map, group: "Core" },
  { id: "jobs", label: "Jobs", href: "/jobs", icon: Briefcase, group: "Career" },
  {
    id: "applications",
    label: "Applications",
    href: "/applications",
    icon: ClipboardCheck,
    group: "Career",
  },
  { id: "companies", label: "Companies", href: "/companies", icon: Building2, group: "Career" },
  {
    id: "international",
    label: "International",
    href: "/international",
    icon: Globe2,
    group: "Career",
  },
  { id: "skills", label: "Skills", href: "/skills", icon: Sparkles, group: "Growth" },
  { id: "academics", label: "Academics", href: "/academics", icon: GraduationCap, group: "Growth" },
  {
    id: "apprenticeship",
    label: "Apprenticeship",
    href: "/apprenticeship",
    icon: Factory,
    group: "Growth",
  },
  { id: "practice", label: "Practice", href: "/practice", icon: Code2, group: "Growth" },
  { id: "documents", label: "Documents", href: "/documents", icon: FileText, group: "System" },
  { id: "settings", label: "Settings", href: "/settings", icon: Settings, group: "System" },
];

export const MOBILE_BOTTOM_NAV_IDS = ["home", "roadmap", "jobs", "apprenticeship"] as const;

export type QuickActionKind = "job" | "task" | "practice" | "apprenticeship";

export function dispatchQuickAction(kind: QuickActionKind): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pathtracker:quick-action", { detail: { kind } }));
  }
}
