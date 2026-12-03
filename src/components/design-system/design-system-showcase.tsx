"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Building2,
  Calendar,
  Check,
  Command as CommandIcon,
  Factory,
  FolderOpen,
  Info,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { pageVariants, staggerContainerVariants, staggerItemVariants } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FormField, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/components/ui/toaster";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { Skeleton, SkeletonCard, SkeletonText } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { openCommandPalette } from "@/components/shared/command-palette";

const COLOR_TOKENS = [
  {
    name: "Canvas",
    token: "--bg-canvas",
    swatchClass: "bg-canvas border-hairline",
    role: "Page background",
  },
  {
    name: "Surface",
    token: "--bg-surface",
    swatchClass: "bg-surface border-hairline",
    role: "Cards & dialogs",
  },
  {
    name: "Subtle",
    token: "--bg-subtle",
    swatchClass: "bg-subtle border-hairline",
    role: "Grouped wells & tabs",
  },
  {
    name: "Accent",
    token: "--accent",
    swatchClass: "bg-accent border-transparent",
    role: "Primary actions & focus",
  },
  {
    name: "Success",
    token: "--success",
    swatchClass: "bg-success border-transparent",
    role: "Completed & on-track",
  },
  {
    name: "Warning",
    token: "--warning",
    swatchClass: "bg-warning border-transparent",
    role: "Upcoming deadlines",
  },
  {
    name: "Danger",
    token: "--danger",
    swatchClass: "bg-danger border-transparent",
    role: "Errors & critical gaps",
  },
] as const;

const STAGGER_DEMO_ITEMS = [
  {
    company: "Fauji Fertilizer Company (FFC)",
    cycle: "Q3 2028 Intake",
    score: 86,
    status: "Primary",
  },
  { company: "PARCO — Pak-Arab Refinery", cycle: "Q4 2028 Intake", score: 78, status: "Target" },
  { company: "HUBCO Energy Systems", cycle: "Q4 2028 Intake", score: 74, status: "Target" },
  { company: "ADNOC Graduate IT (UAE)", cycle: "Jan 2029 Intake", score: 65, status: "Secondary" },
] as const;

/**
 * Interactive PathTracker Design System Review Page (Development Only).
 */
export function DesignSystemShowcase() {
  const [readinessValue, setReadinessValue] = React.useState(78);
  const [staggerKey, setStaggerKey] = React.useState(0);
  const [buttonLoading, setButtonLoading] = React.useState(false);
  const [targetRole, setTargetRole] = React.useState("it-mto");
  const [sampleInput, setSampleInput] = React.useState("FFC Mirpur Mathelo — IT/OT Audit");
  const [errorInput, setErrorInput] = React.useState("invalid-url");
  const [showSkeletonPreview, setShowSkeletonPreview] = React.useState(false);

  const triggerLoadingDemo = () => {
    setButtonLoading(true);
    window.setTimeout(() => {
      setButtonLoading(false);
      toast.success("Action completed", {
        description: "Async button loading state returned cleanly.",
      });
    }, 900);
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <section className="border-hairline flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent" dot>
              Development Preview
            </Badge>
            <Badge variant="neutral">8px Grid</Badge>
            <Badge variant="neutral">WCAG AA Contrast</Badge>
          </div>
          <h1 className="type-display text-foreground">PathTracker Design System</h1>
          <p className="type-body text-secondary max-w-2xl">
            Editorial precision, restrained warm-neutral surfaces, deep architectural teal accent,
            and motion choreography tailored for multi-year career planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ThemeToggle variant="segmented" />
          <Button variant="outline" size="sm" onClick={openCommandPalette}>
            <CommandIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Cmd+K</span>
          </Button>
        </div>
      </section>

      {/* 1. Color Palette */}
      <SectionBlock
        overline="01 · Palette & Surface Hierarchy"
        title="Restrained Color Tokens"
        description="Warm alabaster and obsidian neutrals paired with a single confident teal accent and clear semantic status tones."
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {COLOR_TOKENS.map((item) => (
            <div
              key={item.token}
              className="bg-surface border-hairline flex flex-col gap-3 rounded-lg border p-3 shadow-xs"
            >
              <div className={`h-14 w-full rounded-[6px] border ${item.swatchClass}`} />
              <div className="flex flex-col gap-0.5">
                <span className="text-foreground text-xs font-semibold">{item.name}</span>
                <span className="type-mono-num text-muted text-[11px]">{item.token}</span>
                <span className="text-secondary text-[11px]">{item.role}</span>
              </div>
            </div>
          ))}
        </div>
      </SectionBlock>

      {/* 2. Typography */}
      <SectionBlock
        overline="02 · Typography Scale"
        title="Editorial Serif, Clean Sans & Tabular Mono"
        description="Fraunces is reserved for display & page headings; Plus Jakarta Sans handles UI and body copy; JetBrains Mono anchors numbers, dates, and code."
      >
        <Card>
          <CardContent className="divide-hairline flex flex-col divide-y pt-6">
            <TypeRow label="Display · Fraunces" meta="clamp(32px–44px) / 1.12">
              <p className="type-display text-foreground">2028 MTO Readiness</p>
            </TypeRow>
            <TypeRow label="H1 · Fraunces" meta="clamp(26px–34px) / 1.18">
              <p className="type-h1 text-foreground">FFC Plant Apprenticeship Logbook</p>
            </TypeRow>
            <TypeRow label="H2 · Plus Jakarta Sans" meta="20px / 600">
              <p className="type-h2 text-foreground">Target Industrial Employers</p>
            </TypeRow>
            <TypeRow label="H3 · Plus Jakarta Sans" meta="16px / 600">
              <p className="type-h3 text-foreground">Semester 5 Coursework & DSA Milestones</p>
            </TypeRow>
            <TypeRow label="Body · Plus Jakarta Sans" meta="15px / 1.6">
              <p className="type-body text-secondary max-w-2xl">
                Translate plant-floor OT/IT reliability observations into structured STAR interview
                narratives backed by measurable engineering outcomes.
              </p>
            </TypeRow>
            <TypeRow label="Mono & Overline · JetBrains Mono" meta="11px–24px tabular-nums">
              <div className="flex flex-wrap items-baseline gap-6">
                <span className="type-overline text-muted">GRADUATION · 2028-12-31</span>
                <span className="type-mono-num text-foreground text-xl font-semibold">
                  CGPA 3.84 / 4.00
                </span>
                <span className="type-mono-num text-accent text-xl font-semibold">
                  <AnimatedNumber value={readinessValue} suffix="%" />
                </span>
              </div>
            </TypeRow>
          </CardContent>
        </Card>
      </SectionBlock>

      {/* 3. Motion & Progress */}
      <SectionBlock
        overline="03 · Motion & Quantitative Progress"
        title="Choreography, Animated Numbers & Progress Indicators"
        description="Spring and cubic-bezier transitions tuned between 160ms and 360ms, automatically honoring prefers-reduced-motion."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Animated Progress Bars & Rings</CardTitle>
                  <CardDescription>
                    Adjust target readiness to inspect smooth numeric and SVG transitions.
                  </CardDescription>
                </div>
                <ProgressRing
                  value={readinessValue}
                  size={84}
                  tone={
                    readinessValue >= 80 ? "success" : readinessValue >= 55 ? "accent" : "warning"
                  }
                  sublabel="SCORE"
                />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Progress
                value={readinessValue}
                label="Overall MTO Readiness"
                showValue
                tone="accent"
              />
              <Progress
                value={92}
                label="FFC Plant Logbook Streak"
                showValue
                tone="success"
                size="sm"
              />
              <Progress
                value={62}
                label="System Design & Cloud Labs"
                showValue
                tone="warning"
                size="sm"
              />
              <Progress
                value={28}
                label="IELTS & International Prep"
                showValue
                tone="danger"
                size="sm"
              />

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {[35, 64, 78, 94].map((preset) => (
                  <Button
                    key={preset}
                    size="sm"
                    variant={readinessValue === preset ? "primary" : "outline"}
                    onClick={() => setReadinessValue(preset)}
                  >
                    <span className="type-mono-num">{preset}%</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Staggered List Reveal</CardTitle>
                  <CardDescription>
                    45ms item stagger for tables and pipeline cards.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStaggerKey((prev) => prev + 1)}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <motion.ul
                key={staggerKey}
                variants={staggerContainerVariants}
                initial="initial"
                animate="animate"
                className="flex flex-col gap-2"
              >
                {STAGGER_DEMO_ITEMS.map((item) => (
                  <motion.li
                    key={item.company}
                    variants={staggerItemVariants}
                    className="bg-subtle border-hairline flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-foreground truncate text-sm font-medium">{item.company}</p>
                      <p className="type-mono-num text-muted text-xs">{item.cycle}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <Badge variant={item.status === "Primary" ? "accent" : "neutral"}>
                        {item.status}
                      </Badge>
                      <span className="type-mono-num text-foreground text-xs font-semibold">
                        {item.score}%
                      </span>
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            </CardContent>
          </Card>
        </div>
      </SectionBlock>

      {/* 4. Buttons & Badges */}
      <SectionBlock
        overline="04 · Actions & Status"
        title="Buttons & Semantic Badges"
        description="Clear visual hierarchy across primary, secondary, outline, ghost, and destructive actions."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Button Variants & States</CardTitle>
              <CardDescription>
                Includes press scale feedback, loading spinner, and icon sizes.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Delete</Button>
                <Button variant="danger-outline">Remove</Button>
                <Button variant="link">Text link</Button>
              </div>

              <div className="border-hairline flex flex-wrap items-center gap-2.5 border-t pt-4">
                <Button size="sm" variant="primary">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Small</span>
                </Button>
                <Button size="md" variant="outline">
                  Medium
                </Button>
                <Button size="lg" variant="primary">
                  Large CTA
                </Button>
                <Button size="icon" variant="outline" aria-label="Filter items">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button variant="primary" loading={buttonLoading} onClick={triggerLoadingDemo}>
                  {buttonLoading ? "Saving..." : "Test Loading"}
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Badges & Status Indicators</CardTitle>
              <CardDescription>
                Compact semantic tokens for pipeline stages and readiness health.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">BS CS · Sem 5</Badge>
                <Badge variant="accent" dot>
                  Active Track
                </Badge>
                <Badge variant="success" dot>
                  Shortlisted
                </Badge>
                <Badge variant="warning" dot>
                  Deadline in 14d
                </Badge>
                <Badge variant="danger" dot>
                  Missing Prerequisite
                </Badge>
                <Badge variant="outline">Draft</Badge>
              </div>
              <p className="type-body-sm text-muted">
                All badge combinations maintain WCAG AA contrast in both warm light mode and dark
                slate mode.
              </p>
            </CardContent>
          </Card>
        </div>
      </SectionBlock>

      {/* 5. Cards & Form Controls */}
      <SectionBlock
        overline="05 · Surfaces & Form Inputs"
        title="Cards, Inputs & Select Controls"
        description="Hairline 1px borders, clear validation feedback, and keyboard-accessible Radix Select menus."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card variant="default">
              <CardHeader>
                <CardTitle>Default Card</CardTitle>
                <CardDescription>Standard surface elevation</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="type-body-sm text-secondary">
                  Used for structured metrics and tables.
                </p>
              </CardContent>
            </Card>

            <Card variant="interactive">
              <CardHeader>
                <CardTitle>Interactive Card</CardTitle>
                <CardDescription>Hover lift + stronger border</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="type-body-sm text-secondary">
                  Used for clickable targets and log entries.
                </p>
              </CardContent>
            </Card>

            <Card variant="subtle">
              <CardHeader>
                <CardTitle>Subtle Well</CardTitle>
                <CardDescription>Recessed grouping surface</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="type-body-sm text-secondary">Pairs cleanly inside parent panels.</p>
              </CardContent>
            </Card>

            <Card variant="accent">
              <CardHeader>
                <CardTitle>Accent Callout</CardTitle>
                <CardDescription>Focused guidance surface</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="type-body-sm text-accent-soft-fg">
                  Highlights high-priority next actions.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Form Fields & Validation States</CardTitle>
              <CardDescription>
                Default, leading icon, error feedback, disabled, and Select.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <FormField
                id="ds-log-title"
                label="Apprenticeship Observation Title"
                hint="Concise summary for STAR story tagging."
                required
              >
                <Input
                  id="ds-log-title"
                  value={sampleInput}
                  onChange={(e) => setSampleInput(e.target.value)}
                  leadingIcon={<Factory className="h-4 w-4" />}
                />
              </FormField>

              <FormField
                id="ds-portal-url"
                label="Application Portal URL"
                error="Enter a valid HTTPS URL (e.g., https://careers.ffc.com.pk)."
              >
                <Input
                  id="ds-portal-url"
                  value={errorInput}
                  onChange={(e) => setErrorInput(e.target.value)}
                  error
                  leadingIcon={<Search className="h-4 w-4" />}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField id="ds-track-select" label="Target Role Track">
                  <Select value={targetRole} onValueChange={setTargetRole}>
                    <SelectTrigger id="ds-track-select">
                      <SelectValue placeholder="Choose a track" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Pakistan Industrial</SelectLabel>
                        <SelectItem value="it-mto">IT Management Trainee (MTO)</SelectItem>
                        <SelectItem value="erp-sap">SAP / Enterprise Systems</SelectItem>
                      </SelectGroup>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>International Graduate</SelectLabel>
                        <SelectItem value="gulf-grad">UAE / Qatar / Saudi IT</SelectItem>
                        <SelectItem value="tr-cn">Turkey / China Tech Track</SelectItem>
                        <SelectItem value="archived" disabled>
                          Archived Cycle (Closed)
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField id="ds-disabled-input" label="Locked Graduation Year">
                  <Input
                    id="ds-disabled-input"
                    value="December 2028"
                    disabled
                    leadingIcon={<Calendar className="h-4 w-4" />}
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>
        </div>
      </SectionBlock>

      {/* 6. Tabs, Overlays, Tooltips & Toasts */}
      <SectionBlock
        overline="06 · Navigation & Overlays"
        title="Tabs, Dialog, Sheet, Tooltip, Toast & Command Palette"
        description="Accessible Radix primitives styled with hairline borders, smooth surfaces, and keyboard navigation."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tabs (Pill & Underline)</CardTitle>
              <CardDescription>Two clean variants depending on hierarchy depth.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <Tabs defaultValue="pak">
                <TabsList variant="pill">
                  <TabsTrigger variant="pill" value="pak">
                    Pakistan MTOs
                  </TabsTrigger>
                  <TabsTrigger variant="pill" value="intl">
                    International
                  </TabsTrigger>
                  <TabsTrigger variant="pill" value="archive" disabled>
                    Archived
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="pak">
                  <div className="bg-subtle border-hairline rounded-md border p-3.5 text-sm">
                    Primary targets: FFC, Fatima Fertilizer, HUBCO, PARCO.
                  </div>
                </TabsContent>
                <TabsContent value="intl">
                  <div className="bg-subtle border-hairline rounded-md border p-3.5 text-sm">
                    Secondary targets: UAE, Qatar, Saudi Arabia, Turkey, China.
                  </div>
                </TabsContent>
              </Tabs>

              <Tabs defaultValue="overview">
                <TabsList variant="underline">
                  <TabsTrigger variant="underline" value="overview">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger variant="underline" value="prep">
                    Interview Prep
                  </TabsTrigger>
                  <TabsTrigger variant="underline" value="logs">
                    Plant Logs
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="overview">
                  <p className="type-body-sm text-secondary">
                    Underline tabs anchor full-width detail pages without adding box clutter.
                  </p>
                </TabsContent>
                <TabsContent value="prep">
                  <p className="type-body-sm text-secondary">
                    Track technical, aptitude, and panel interview readiness per company.
                  </p>
                </TabsContent>
                <TabsContent value="logs">
                  <p className="type-body-sm text-secondary">
                    Link FFC apprenticeship entries directly to MTO competency themes.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Overlays, Tooltips & Toast Feedback</CardTitle>
              <CardDescription>Click any trigger to inspect live behavior.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="primary">Open Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Target Company</DialogTitle>
                      <DialogDescription>
                        Register an industrial MTO or international graduate pipeline entry.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-3 py-1">
                      <FormField id="dialog-company" label="Organization">
                        <Input
                          id="dialog-company"
                          defaultValue="Fatima Fertilizer"
                          leadingIcon={<Building2 className="h-4 w-4" />}
                        />
                      </FormField>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button
                          variant="primary"
                          onClick={() => toast.success("Target company preview saved")}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Save Target</span>
                        </Button>
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline">Open Sheet Drawer</Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle>FFC Apprenticeship Detail</SheetTitle>
                      <SheetDescription>
                        Side drawers hold dense metadata without losing list context.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="flex flex-col gap-4 py-2">
                      <div className="bg-subtle border-hairline rounded-md border p-4">
                        <span className="type-overline text-muted">Competency Link</span>
                        <p className="text-foreground mt-1 text-sm font-medium">
                          Plant Historian & Downtime Telemetry
                        </p>
                        <p className="type-body-sm text-secondary mt-1">
                          Connects real plant instrumentation data to SQL reporting and BI tools.
                        </p>
                      </div>
                      <Progress value={84} label="STAR Story Completeness" showValue />
                    </div>
                    <SheetFooter>
                      <SheetClose asChild>
                        <Button variant="outline">Close</Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button
                          variant="primary"
                          onClick={() => toast.info("Drawer state acknowledged")}
                        >
                          Done
                        </Button>
                      </SheetClose>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="secondary" size="icon" aria-label="Design system info">
                      <Info className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Press Cmd/Ctrl + K anytime to jump</TooltipContent>
                </Tooltip>
              </div>

              <div className="border-hairline flex flex-wrap items-center gap-2 border-t pt-4">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.success("Milestone logged", {
                      description: "Semester 5 Database Systems project marked complete.",
                    })
                  }
                >
                  Success Toast
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.info("Intake window note", {
                      description: "FFC IT MTO applications typically open in Q3.",
                    })
                  }
                >
                  Info Toast
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.warning("IELTS reminder", {
                      description: "Schedule mock exam 6 months prior to Gulf applications.",
                    })
                  }
                >
                  Warning Toast
                </Button>
                <Button
                  size="sm"
                  variant="danger-outline"
                  onClick={() =>
                    toast.error("Sync failed", {
                      description: "Unable to reach database. Your draft remains intact.",
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Error Toast</span>
                </Button>
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-muted text-xs">
                Command Palette shortcut:{" "}
                <span className="type-mono-num text-foreground">Cmd/Ctrl + K</span>
              </span>
              <Button size="sm" variant="ghost" onClick={openCommandPalette}>
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Launch Palette</span>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </SectionBlock>

      {/* 7. Skeleton & Empty States */}
      <SectionBlock
        overline="07 · Resilience States"
        title="Skeleton Loaders & Empty States"
        description="Every async view ships with calm shimmer skeletons and actionable empty states."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Skeleton Loaders</CardTitle>
                  <CardDescription>Toggle between live content and loading state.</CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowSkeletonPreview((prev) => !prev)}
                >
                  {showSkeletonPreview ? "Show Loaded" : "Show Skeleton"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {showSkeletonPreview ? (
                <div className="flex flex-col gap-4">
                  <SkeletonCard />
                  <div className="bg-subtle border-hairline flex items-center gap-3 rounded-md border p-3.5">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton className="h-3.5 w-40" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <Card variant="subtle">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle>FFC Urea Unit Telemetry</CardTitle>
                        <Badge variant="success" dot>
                          Logged
                        </Badge>
                      </div>
                      <CardDescription className="type-mono-num">2026-12-03</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="type-body-sm text-secondary">
                        Mapped shift alarm logs into structured SQL tables for preventive analytics.
                      </p>
                    </CardContent>
                  </Card>
                  <SkeletonText lines={2} />
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            <EmptyState
              icon={FolderOpen}
              title="No FFC plant logs recorded yet"
              description="Document your first plant IT/OT observation or automation win to build STAR interview stories."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    toast.success("Ready for Phase 3 Logbook", {
                      description: "Empty state primary CTA is wired and responsive.",
                    })
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Log First Observation</span>
                </Button>
              }
              secondaryAction={
                <Button variant="outline" size="sm" onClick={openCommandPalette}>
                  Quick Jump
                </Button>
              }
            />
          </div>
        </div>
      </SectionBlock>
    </motion.div>
  );
}

interface SectionBlockProps {
  overline: string;
  title: string;
  description: string;
  children: React.ReactNode;
}

function SectionBlock({ overline, title, description, children }: SectionBlockProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="type-overline text-accent">{overline}</span>
        <h2 className="type-h1 text-foreground">{title}</h2>
        <p className="type-body-sm text-muted max-w-2xl">{description}</p>
      </div>
      {children}
    </section>
  );
}

function TypeRow({
  label,
  meta,
  children,
}: {
  label: string;
  meta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0 md:grid-cols-12 md:items-baseline">
      <div className="md:col-span-4">
        <p className="text-foreground text-xs font-semibold">{label}</p>
        <p className="type-mono-num text-muted text-[11px]">{meta}</p>
      </div>
      <div className="md:col-span-8">{children}</div>
    </div>
  );
}
