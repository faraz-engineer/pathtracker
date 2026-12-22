"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Command as CommandIcon,
  Factory,
  Gauge,
  Info,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { FormField, Input } from "@/components/ui/input";
import { Progress, ProgressRing } from "@/components/ui/progress";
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
import { Skeleton, SkeletonCard, SkeletonTable, SkeletonText } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ActivityAreaChart, ActivityBarChart } from "@/components/shared/activity-chart";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { openCommandPalette } from "@/components/shared/command-palette";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatCard } from "@/components/shared/stat-card";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const COLOR_TOKENS = [
  { name: "Canvas", token: "--bg-canvas", cls: "bg-canvas border-hairline", role: "App backdrop" },
  {
    name: "Surface",
    token: "--bg-surface",
    cls: "bg-surface border-hairline",
    role: "Bento cards",
  },
  {
    name: "Elevated",
    token: "--bg-elevated",
    cls: "bg-elevated border-hairline",
    role: "Dialogs & drawers",
  },
  { name: "Subtle", token: "--bg-subtle", cls: "bg-subtle border-hairline", role: "Wells & pills" },
  {
    name: "Emerald",
    token: "--accent",
    cls: "bg-accent border-transparent",
    role: "Primary accent",
  },
  { name: "Amber", token: "--warning", cls: "bg-warning border-transparent", role: "Warning" },
  { name: "Rose", token: "--danger", cls: "bg-danger border-transparent", role: "Danger" },
  { name: "Sky", token: "--info", cls: "bg-info border-transparent", role: "Info" },
] as const;

const CHART_SAMPLE = [
  { label: "W1", primary: 14, secondary: 18 },
  { label: "W2", primary: 17, secondary: 19 },
  { label: "W3", primary: 16, secondary: 21 },
  { label: "W4", primary: 21, secondary: 20 },
  { label: "W5", primary: 24, secondary: 22, highlight: true },
];

interface SampleRow {
  id: string;
  target: string;
  track: string;
  fit: number;
  stage: "Priority" | "Preparing" | "Tracking";
}

const TABLE_SAMPLE: SampleRow[] = [
  { id: "1", target: "FFC", track: "Pakistan IT MTO", fit: 82, stage: "Priority" },
  { id: "2", target: "PARCO", track: "Pakistan IT MTO", fit: 69, stage: "Preparing" },
  { id: "3", target: "ADNOC / UAE", track: "International Grad", fit: 66, stage: "Tracking" },
];

const SAMPLE_COLUMNS: readonly DataTableColumn<SampleRow>[] = [
  {
    key: "target",
    header: "Target",
    render: (row) => <span className="text-foreground font-medium">{row.target}</span>,
  },
  {
    key: "track",
    header: "Track",
    render: (row) => <span className="text-secondary">{row.track}</span>,
  },
  {
    key: "stage",
    header: "Stage",
    render: (row) => (
      <Badge
        dot
        variant={
          row.stage === "Priority" ? "accent" : row.stage === "Preparing" ? "info" : "neutral"
        }
      >
        {row.stage}
      </Badge>
    ),
  },
  {
    key: "fit",
    header: "Fit",
    align: "right",
    render: (row) => <span className="type-mono-num text-foreground font-medium">{row.fit}%</span>,
  },
];

/**
 * Development-only Design System showcase rendering every PathTracker token
 * and component in all interactive and static states.
 */
export function DesignSystemShowcase() {
  const [counter, setCounter] = React.useState(74);
  const [selectedTrack, setSelectedTrack] = React.useState("pakistan_mto");

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <section className="border-hairline flex flex-col justify-between gap-6 border-b pb-6 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <Badge variant="accent" dot>
              Dev Only · /design-system
            </Badge>
            <Badge variant="neutral">Emerald &amp; Carbon System</Badge>
          </div>
          <h1 className="type-display text-foreground">PathTracker Component Gallery</h1>
          <p className="type-body text-secondary max-w-2xl">
            Every design token, typographic step, interactive primitive, chart restyle, and motion
            pattern in one inspection surface.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ThemeToggle variant="segmented" />
          <Button type="button" variant="outline" onClick={openCommandPalette}>
            <CommandIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open ⌘K</span>
          </Button>
        </div>
      </section>

      {/* 1. Color System */}
      <section className="flex flex-col gap-4">
        <SectionHeader
          overline="01 · Palette"
          title="Surfaces, Borders & Semantic Accents"
          description="Dark-first #0A0A0B canvas paired with crisp #FAFAF9 light mode and #10B981 emerald accent."
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {COLOR_TOKENS.map((item) => (
            <Card key={item.name} padding="compact" className="gap-2.5">
              <div className={`h-14 w-full rounded-md border ${item.cls}`} />
              <div className="flex flex-col gap-0.5">
                <span className="type-label text-foreground">{item.name}</span>
                <span className="type-mono-num text-muted text-[11px]">{item.token}</span>
                <span className="text-muted text-[11px]">{item.role}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 2. Typography Scale */}
      <section className="flex flex-col gap-4">
        <SectionHeader
          overline="02 · Typography"
          title="Geist Sans, Instrument Serif & Geist Mono"
          description="Strict scale across 12 / 13 / 14 / 16 / 20 / 28 / 40 / 64px with tabular-nums on metrics."
        />
        <Card padding="default" spotlight={false}>
          <div className="divide-y divide-[var(--border-hairline)]">
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3 first:pt-0">
              <span className="type-overline text-muted w-40">64px · Hero Metric</span>
              <span className="type-hero-num text-foreground flex-1">744</span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">40px · Display Serif</span>
              <span className="type-display text-foreground flex-1">
                Industrial IT MTO Readiness
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">28px · Heading H1</span>
              <span className="type-h1 text-foreground flex-1">
                Fauji Fertilizer Company &amp; BS CS 2028
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">20px · Heading H2</span>
              <span className="type-h2 text-foreground flex-1">
                Weekly Execution &amp; Target Pipeline
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">16px · Heading H3</span>
              <span className="type-h3 text-foreground flex-1">
                SCADA Alarm Triage &amp; SAP PM Exposure
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">14px · Body UI</span>
              <span className="type-body text-secondary flex-1">
                Tightly spaced Geist Sans body copy built for dense engineering workflows.
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3">
              <span className="type-overline text-muted w-40">13px · Label (500)</span>
              <span className="type-label text-foreground flex-1">
                Pakistan Industrial MTO · Primary Career Track
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 py-3 last:pb-0">
              <span className="type-overline text-muted w-40">12px · Mono Tabular</span>
              <span className="type-mono-num text-muted flex-1 text-xs">
                2028-12-20 · 312.5 HRS · 82.4% READINESS
              </span>
            </div>
          </div>
        </Card>
      </section>

      {/* 3. Buttons & Badges */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <span className="type-overline text-accent-text">03 · Actions</span>
            <CardTitle>Buttons (Variants, Sizes &amp; States)</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="danger-outline">Danger Outline</Button>
              <Button variant="link">Link Action</Button>
            </div>
            <div className="border-hairline flex flex-wrap items-center gap-2 border-t pt-4">
              <Button size="sm" variant="primary">
                <Plus className="h-3.5 w-3.5" />
                Small
              </Button>
              <Button size="md" variant="primary">
                Medium
              </Button>
              <Button size="lg" variant="primary">
                Large
              </Button>
              <Button size="icon" variant="outline" aria-label="Settings">
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </Button>
              <Button loading variant="secondary">
                Saving
              </Button>
              <Button disabled variant="outline">
                Disabled
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <span className="type-overline text-accent-text">04 · Status</span>
            <CardTitle>Semantic Badges</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">Neutral</Badge>
              <Badge variant="accent" dot>
                Emerald On Track
              </Badge>
              <Badge variant="info" dot>
                Sky Preparing
              </Badge>
              <Badge variant="warning" dot>
                Amber Attention
              </Badge>
              <Badge variant="danger" dot>
                Rose At Risk
              </Badge>
              <Badge variant="outline">Outline</Badge>
            </div>
            <div className="border-hairline flex flex-wrap gap-2 border-t pt-4">
              <Badge variant="accent">FFC</Badge>
              <Badge variant="accent">Fatima Fertilizer</Badge>
              <Badge variant="info">HUBCO</Badge>
              <Badge variant="info">PARCO</Badge>
              <Badge variant="neutral">UAE · Qatar · Saudi</Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 4. Cards & Stat Cards */}
      <section className="flex flex-col gap-4">
        <SectionHeader
          overline="05 · Surfaces & Metrics"
          title="Spotlight Cards & @number-flow/react Stat Cards"
          description="Move your cursor over cards to inspect the subtle emerald spotlight highlight."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCounter((prev) => (prev >= 95 ? 64 : prev + 7))}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Increment Readout</span>
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Readiness Score"
            value={counter}
            suffix="%"
            delta="+6.4%"
            deltaTone="accent"
            icon={Gauge}
            footnote="Live @number-flow/react transition"
          />
          <StatCard
            label="FFC Plant Hours"
            value={312.5}
            decimals={1}
            suffix="h"
            delta="+12h"
            deltaTone="info"
            icon={Factory}
            footnote="Tabular Geist Mono alignment"
          />
          <StatCard
            label="Target Companies"
            value={9}
            delta="4 PK · 5 Intl"
            deltaDirection="flat"
            deltaTone="neutral"
            icon={Building2}
            footnote="MTO & Global Graduate tracks"
          />
          <StatCard
            label="Serif Hero Stat"
            value={744}
            serifValue
            delta="Dec 2028"
            deltaDirection="flat"
            deltaTone="warning"
            icon={Target}
            footnote="Instrument Serif 40px variant"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card variant="default">
            <CardHeader>
              <CardTitle>Default Card</CardTitle>
              <CardDescription>12px radius, hairline border, top inner highlight.</CardDescription>
            </CardHeader>
            <CardFooter>
              <span className="type-mono-num text-muted text-xs">surface</span>
            </CardFooter>
          </Card>

          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Elevated Card</CardTitle>
              <CardDescription>
                Higher surface contrast for hero &amp; focal blocks.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <span className="type-mono-num text-muted text-xs">elevated</span>
            </CardFooter>
          </Card>

          <Card variant="interactive">
            <CardHeader>
              <CardTitle>Interactive Card</CardTitle>
              <CardDescription>Border strengthens &amp; spotlight tracks pointer.</CardDescription>
            </CardHeader>
            <CardFooter>
              <span className="type-mono-num text-accent-text text-xs">hover me</span>
            </CardFooter>
          </Card>

          <Card variant="accent" spotlight={false}>
            <CardHeader>
              <CardTitle>Emerald Tint</CardTitle>
              <CardDescription>Reserved sparingly for high-signal callouts.</CardDescription>
            </CardHeader>
            <CardFooter>
              <span className="type-mono-num text-accent-soft-fg text-xs">accent-soft</span>
            </CardFooter>
          </Card>
        </div>
      </section>

      {/* 5. Form Controls & Overlays */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <span className="type-overline text-accent-text">06 · Forms</span>
            <CardTitle>Inputs &amp; Select States</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ds-input-default" label="Company Name" required>
              <Input
                id="ds-input-default"
                placeholder="e.g. Fatima Fertilizer"
                leadingIcon={<Search className="h-3.5 w-3.5" />}
              />
            </FormField>

            <FormField id="ds-select" label="Career Track">
              <Select value={selectedTrack} onValueChange={setSelectedTrack}>
                <SelectTrigger id="ds-select">
                  <SelectValue placeholder="Choose track" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Primary</SelectLabel>
                    <SelectItem value="pakistan_mto">Pakistan Industrial MTO</SelectItem>
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Secondary</SelectLabel>
                    <SelectItem value="international_graduate">International Graduate</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              id="ds-input-error"
              label="CGPA Validation"
              error="Enter a value between 0.00 and 4.00."
            >
              <Input id="ds-input-error" defaultValue="4.50" error />
            </FormField>

            <FormField id="ds-input-disabled" label="Cohort Year">
              <Input id="ds-input-disabled" value="2028 Graduation" disabled />
            </FormField>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <span className="type-overline text-accent-text">07 · Overlays &amp; Feedback</span>
            <CardTitle>Dialog, Vaul Drawer, Tooltip &amp; Sonner Toasts</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary">Open Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Milestone Update</DialogTitle>
                    <DialogDescription>
                      Mark BS CS Database Systems project as verified for your MTO portfolio.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        variant="primary"
                        onClick={() => toast.success("Milestone marked complete")}
                      >
                        Confirm
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Drawer direction="bottom">
                <DrawerTrigger asChild>
                  <Button variant="outline">Open Vaul Drawer</Button>
                </DrawerTrigger>
                <DrawerContent direction="bottom" className="mx-auto max-w-lg">
                  <DrawerHeader>
                    <DrawerTitle>Vaul Bottom Drawer</DrawerTitle>
                    <DrawerDescription>
                      Smooth physics-based sheet for quick mobile &amp; desktop logging.
                    </DrawerDescription>
                  </DrawerHeader>
                  <div className="py-4">
                    <AnimatedNumber
                      value={312}
                      suffix=" hrs logged at FFC"
                      className="text-foreground text-lg font-medium"
                    />
                  </div>
                  <DrawerFooter>
                    <DrawerClose asChild>
                      <Button variant="outline">Close</Button>
                    </DrawerClose>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost">
                    <Info className="h-3.5 w-3.5" />
                    <span>Hover Tooltip</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Elevated hairline tooltip</TooltipContent>
              </Tooltip>
            </div>

            <div className="border-hairline flex flex-wrap gap-2 border-t pt-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() => toast.success("Emerald success toast")}
              >
                <Sparkles className="text-accent h-3.5 w-3.5" />
                Success Toast
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toast.warning("MTO application window opens in 14 days")}
              >
                Warning Toast
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toast.error("Failed to sync shift entry")}
              >
                <Trash2 className="text-danger h-3.5 w-3.5" />
                Error Toast
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 6. Tabs, Progress & Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <span className="type-overline text-accent-text">08 · Tabs &amp; Progress</span>
            <CardTitle>Animated Indicators &amp; Gauges</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Tabs defaultValue="pill-a">
              <TabsList variant="pill">
                <TabsTrigger value="pill-a">Overview</TabsTrigger>
                <TabsTrigger value="pill-b">Pakistan MTO</TabsTrigger>
                <TabsTrigger value="pill-c">International</TabsTrigger>
              </TabsList>
              <TabsContent value="pill-a" className="text-secondary text-xs">
                Spring-animated shared <code className="type-mono-num">layoutId</code> pill tab
                indicator.
              </TabsContent>
              <TabsContent value="pill-b" className="text-secondary text-xs">
                FFC, Fatima Fertilizer, HUBCO, and PARCO readiness summary.
              </TabsContent>
              <TabsContent value="pill-c" className="text-secondary text-xs">
                UAE, Qatar, Saudi Arabia, Turkey, and China graduate targets.
              </TabsContent>
            </Tabs>

            <Tabs defaultValue="u-1">
              <TabsList variant="underline">
                <TabsTrigger value="u-1">Linear Bars</TabsTrigger>
                <TabsTrigger value="u-2">Rings</TabsTrigger>
              </TabsList>
              <TabsContent value="u-1" className="flex flex-col gap-3">
                <Progress value={82} label="FFC Alignment" showValue tone="accent" size="sm" />
                <Progress value={68} label="Plant OT / SCADA" showValue tone="info" size="sm" />
                <Progress value={45} label="IELTS & Visa Prep" showValue tone="warning" size="sm" />
              </TabsContent>
              <TabsContent value="u-2" className="flex items-center justify-around pt-1">
                <ProgressRing value={82} size={82} label="MTO Fit" tone="accent" />
                <ProgressRing value={68} size={82} label="OT Logs" tone="info" />
                <ProgressRing value={45} size={82} label="Intl" tone="warning" />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <span className="type-overline text-accent-text">09 · Data Visualization</span>
            <CardTitle>Restyled Recharts (No Grid Clutter)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <p className="type-caption text-muted mb-2">Gradient Area Trajectory</p>
              <ActivityAreaChart data={CHART_SAMPLE} height={175} />
            </div>
            <div>
              <p className="type-caption text-muted mb-2">Highlighted Bar Breakdown</p>
              <ActivityBarChart data={CHART_SAMPLE} height={175} />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 7. Data Table, Empty State & Skeletons */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <span className="type-overline text-accent-text">10 · Data Table</span>
            <CardTitle>Compact Target Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={TABLE_SAMPLE}
              columns={SAMPLE_COLUMNS}
              getRowKey={(row) => row.id}
              onRowClick={(row) => toast.info(`Selected ${row.target}`)}
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-6">
          <EmptyState
            size="compact"
            title="No apprenticeship logs for this filter"
            description="Minimal custom inline SVG illustration paired with a single clear primary action."
            action={
              <Button
                size="sm"
                variant="primary"
                onClick={() => toast.success("Empty state action clicked")}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Entry</span>
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SkeletonCard />
            <div className="pt-surface-card flex flex-col justify-between p-5">
              <SkeletonText lines={4} />
              <Skeleton className="mt-4 h-7 w-24" />
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 pb-4">
        <span className="type-overline text-muted">11 · Table Loading Skeleton</span>
        <SkeletonTable rows={3} />
      </section>
    </motion.div>
  );
}
