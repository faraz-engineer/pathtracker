"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  Compass,
  Layers,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/lib/motion";
import { signOutAction } from "@/features/auth/actions";
import type { ReminderRecord, TelegramSettings } from "@/features/reminders/queries";
import { NotificationsDrawer } from "@/features/reminders/components/notifications-drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { CommandPalette } from "@/components/shared/command-palette";
import { OfflineBanner } from "@/components/shared/offline-banner";
import {
  MOBILE_BOTTOM_NAV_IDS,
  PRIMARY_NAV_ITEMS,
  type NavRouteItem,
} from "@/components/shared/navigation-config";

interface AppShellProps {
  isDev: boolean;
  userEmail?: string | null;
  reminders?: ReminderRecord[];
  telegramSettings?: TelegramSettings;
  children: React.ReactNode;
}

const NAV_GROUPS = ["Core", "Career", "Growth", "System"] as const;

/**
 * PathTracker Application Shell:
 * - Collapsible desktop sidebar with grouped routes & shared layoutId active pill
 * - Top command bar with Cmd+K search trigger, notifications bell, theme toggle, and accessible user menu
 * - Mobile bottom navigation bar + Vaul "More" sheet covering all 11 routes
 * - Omits dashboard chrome on /login
 */
export function AppShell({
  isDev,
  userEmail = null,
  reminders = [],
  telegramSettings = { telegramChatId: "", telegramEnabled: false, isBotConfigured: false },
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUserMenuOpen(false);
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  if (pathname === "/login") {
    return <main className="relative flex-1">{children}</main>;
  }

  const activeRoute =
    PRIMARY_NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? null;

  const pageLabel =
    pathname === "/design-system" ? "Design System" : (activeRoute?.label ?? "Today");

  const mobilePrimaryItems = MOBILE_BOTTOM_NAV_IDS.map((id) =>
    PRIMARY_NAV_ITEMS.find((item) => item.id === id)!
  );

  const initials = userEmail ? userEmail.slice(0, 2).toUpperCase() : "FZ";

  return (
    <>
      <div className="flex min-h-screen w-full">
        {/* Desktop Collapsible Sidebar */}
        <aside
          aria-label="Primary sidebar"
          className={cn(
            "border-hairline bg-surface/60 sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 md:flex",
            collapsed ? "w-[68px]" : "w-56"
          )}
        >
          <div
            className={cn(
              "border-hairline flex h-14 items-center border-b px-3",
              collapsed ? "justify-center gap-1" : "justify-between"
            )}
          >
            <Link
              href="/"
              className="group focus-visible:outline-accent flex items-center gap-2.5 rounded-md"
              aria-label="PathTracker Home"
            >
              <span className="bg-accent-soft border-accent-border text-accent flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border transition-transform duration-150 group-hover:scale-105">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {!collapsed && (
                <span className="flex items-baseline gap-1.5">
                  <span className="text-foreground text-[13px] font-semibold tracking-tight">
                    PathTracker
                  </span>
                  <span className="type-mono-num text-muted text-[10px]">2028</span>
                </span>
              )}
            </Link>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setCollapsed((prev) => !prev)}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {collapsed ? "Expand sidebar" : "Collapse sidebar"}
              </TooltipContent>
            </Tooltip>
          </div>

          <nav
            aria-label="Main navigation"
            className="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 py-3.5"
          >
            {NAV_GROUPS.map((groupName) => {
              const items = PRIMARY_NAV_ITEMS.filter((item) => item.group === groupName);
              return (
                <div key={groupName} className="flex flex-col gap-0.5">
                  {!collapsed && (
                    <span className="type-overline text-muted px-2.5 pb-1">{groupName}</span>
                  )}
                  {items.map((item) => (
                    <SidebarNavLink
                      key={item.id}
                      item={item}
                      isActive={
                        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
                      }
                      collapsed={collapsed}
                      layoutGroupId="desktop-sidebar-pill"
                    />
                  ))}
                </div>
              );
            })}

            {isDev && (
              <div className="flex flex-col gap-0.5">
                {!collapsed && <span className="type-overline text-muted px-2.5 pb-1">Dev</span>}
                <SidebarNavLink
                  item={{
                    id: "design-system",
                    label: "Design System",
                    href: "/design-system",
                    icon: Layers,
                    group: "System",
                  }}
                  isActive={pathname === "/design-system"}
                  collapsed={collapsed}
                  layoutGroupId="desktop-sidebar-pill"
                  badge="DEV"
                />
              </div>
            )}
          </nav>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
          {/* Top Command Bar */}
          <header className="border-hairline bg-canvas/85 sticky top-0 z-30 border-b backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-[1320px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-2.5">
                <Link
                  href="/"
                  className="bg-accent-soft border-accent-border text-accent flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border md:hidden"
                  aria-label="PathTracker Home"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-muted hidden text-xs sm:inline">PathTracker</span>
                  <span className="text-muted hidden text-xs sm:inline" aria-hidden="true">
                    /
                  </span>
                  <span className="text-foreground truncate text-[13px] font-medium">
                    {pageLabel}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Open command palette"
                  className={cn(
                    "bg-surface border-hairline text-muted hover:border-border-strong hover:text-foreground",
                    "focus-visible:outline-accent flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border text-xs shadow-xs transition-colors sm:w-64 sm:justify-between sm:gap-2 sm:px-2.5"
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden truncate sm:inline">Search or run...</span>
                  </span>
                  <kbd className="bg-subtle border-hairline type-mono-num hidden rounded-[4px] border px-1.5 py-0.5 text-[10px] sm:inline-block">
                    ⌘K
                  </kbd>
                </button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setNotificationsOpen(true)}
                  aria-label="Open notifications and reminders"
                  className="relative"
                >
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  {reminders.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="bg-accent absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                    />
                  )}
                </Button>

                <ThemeToggle variant="icon" />

                {/* Accessible User Menu */}
                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-label="Open user menu"
                    className="bg-surface border-hairline hover:border-border-strong focus-visible:outline-accent flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs transition-colors"
                  >
                    <span className="bg-accent-soft text-accent-soft-fg type-mono-num flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold">
                      {initials}
                    </span>
                    <ChevronDown className="text-muted h-3 w-3" aria-hidden="true" />
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      aria-label="User account menu"
                      className="bg-elevated border-hairline absolute right-0 mt-2 w-56 rounded-lg border p-1.5 shadow-[var(--surface-highlight),var(--shadow-lg)]"
                    >
                      <div className="border-hairline border-b px-2.5 py-2">
                        <p className="text-foreground truncate text-xs font-medium">
                          {userEmail ?? "Private Workspace"}
                        </p>
                        <p className="type-mono-num text-muted text-[11px]">BS CS · FFC 2028</p>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/settings"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="text-foreground hover:bg-hover flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs transition-colors"
                        >
                          <Settings className="text-muted h-3.5 w-3.5" aria-hidden="true" />
                          <span>Settings</span>
                        </Link>
                        <Link
                          href="/academics"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="text-foreground hover:bg-hover flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs transition-colors"
                        >
                          <User className="text-muted h-3.5 w-3.5" aria-hidden="true" />
                          <span>Academic Profile</span>
                        </Link>
                      </div>

                      <div className="border-hairline border-t pt-1">
                        <form action={signOutAction}>
                          <button
                            type="submit"
                            role="menuitem"
                            className="text-danger-text hover:bg-danger-soft flex w-full cursor-pointer items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs transition-colors"
                          >
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sign Out</span>
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <OfflineBanner />
          <a
            href="#main-content"
            className="bg-elevated text-foreground focus:border-accent sr-only rounded-md px-3 py-1.5 text-xs font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:border"
          >
            Skip to main content
          </a>
          <main id="main-content" className="relative flex-1">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="border-hairline bg-surface/95 fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-5 border-t backdrop-blur-md md:hidden"
      >
        {mobilePrimaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "focus-visible:outline-accent flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
                isActive ? "text-accent" : "text-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          aria-label="Open all navigation sections"
          className="text-muted hover:text-foreground focus-visible:outline-accent flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-medium"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile All-Routes Vaul Sheet */}
      <Drawer open={mobileMoreOpen} onOpenChange={setMobileMoreOpen} direction="bottom">
        <DrawerContent direction="bottom">
          <DrawerHeader>
            <DrawerTitle>Navigate PathTracker</DrawerTitle>
            <DrawerDescription>All career tracks, logs, and workspace settings.</DrawerDescription>
          </DrawerHeader>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-accent-soft border-accent-border text-foreground"
                      : "bg-surface border-hairline text-secondary hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn("h-4 w-4", isActive ? "text-accent" : "text-muted")}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        showDesignSystemLink={isDev}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        reminders={reminders}
        telegramSettings={telegramSettings}
      />
    </>
  );
}

interface SidebarNavLinkProps {
  item: NavRouteItem;
  isActive: boolean;
  collapsed: boolean;
  layoutGroupId: string;
  badge?: string;
}

function SidebarNavLink({ item, isActive, collapsed, layoutGroupId, badge }: SidebarNavLinkProps) {
  const Icon = item.icon;

  const linkEl = (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "focus-visible:outline-accent relative flex items-center rounded-[7px] px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150",
        collapsed ? "justify-center" : "justify-between",
        isActive ? "text-foreground" : "text-muted hover:text-foreground hover:bg-subtle/60"
      )}
    >
      {isActive && (
        <motion.span
          layoutId={layoutGroupId}
          transition={SPRING_SNAPPY}
          aria-hidden="true"
          className="bg-accent-soft border-accent-border absolute inset-0 rounded-[7px] border"
        />
      )}
      <span className="relative z-10 flex items-center gap-2.5">
        <Icon
          className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-accent" : "text-muted")}
          aria-hidden="true"
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </span>
      {!collapsed && badge && (
        <Badge variant="accent" className="relative z-10 px-1.5 py-0 text-[10px]">
          {badge}
        </Badge>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return linkEl;
}
