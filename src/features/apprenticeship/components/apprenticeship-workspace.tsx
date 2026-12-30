"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Copy, Factory, FileText, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { apprenticeshipLogSchema } from "@/lib/validations/entities";
import { convertLogToCvBullet } from "@/features/apprenticeship/cv-bullet";
import type { ApprenticeshipLogItem } from "@/features/apprenticeship/queries";
import {
  createApprenticeshipEntryAction,
  deleteApprenticeshipEntryAction,
  updateApprenticeshipEntryAction,
} from "@/features/apprenticeship/actions";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FormField, Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";

type ApprenticeshipFormValues = z.input<typeof apprenticeshipLogSchema>;

interface ApprenticeshipWorkspaceProps {
  initialLogs: ApprenticeshipLogItem[];
  defaultDateIso: string;
}

export function ApprenticeshipWorkspace({
  initialLogs,
  defaultDateIso,
}: ApprenticeshipWorkspaceProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialLogs);
  const [logs, setLogs] = React.useState(initialLogs);
  if (prevInitial !== initialLogs) {
    setPrevInitial(initialLogs);
    setLogs(initialLogs);
  }

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingLog, setEditingLog] = React.useState<ApprenticeshipLogItem | null>(null);
  const [cvBulletPreview, setCvBulletPreview] = React.useState<{
    title: string;
    bullet: string;
  } | null>(null);

  const totalHours = Math.round(logs.reduce((sum, l) => sum + l.hours, 0) * 10) / 10;
  const uniqueSkillsCount = React.useMemo(
    () => new Set(logs.flatMap((l) => l.skills_used)).size,
    [logs]
  );

  const groupedByMonth = React.useMemo(() => {
    const map = new Map<string, { label: string; items: ApprenticeshipLogItem[] }>();
    for (const log of logs) {
      const monthKey = log.date.slice(0, 7);
      const parsed = new Date(`${log.date}T00:00:00Z`);
      const label = Number.isNaN(parsed.getTime()) ? monthKey : format(parsed, "MMMM yyyy");
      const existing = map.get(monthKey);
      if (existing) {
        existing.items.push(log);
      } else {
        map.set(monthKey, { label, items: [log] });
      }
    }
    return Array.from(map.entries());
  }, [logs]);

  const handleDelete = async (log: ApprenticeshipLogItem) => {
    const prev = logs;
    setLogs((curr) => curr.filter((l) => l.id !== log.id));
    const res = await deleteApprenticeshipEntryAction(log.id);
    if (!res.ok) {
      setLogs(prev);
      toast.error(res.error ?? "Unable to delete log.");
      return;
    }
    toast.info(`Deleted "${log.title}"`);
    router.refresh();
  };

  const handleCopyBullet = async (bullet: string) => {
    try {
      await navigator.clipboard.writeText(bullet);
      toast.success("Copied CV bullet to clipboard");
    } catch {
      toast.info("Select and copy the bullet text above.");
    }
  };

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SectionHeader
          overline="FFC Chemical Plant"
          title="Apprenticeship Logbook"
          description="Monthly log of plant-floor IT/OT observations, DCS/SCADA & SAP PM workflows, and instant CV bullet formatting."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingLog(null);
                setDrawerOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Plant Entry</span>
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Plant Hours"
            value={totalHours}
            decimals={totalHours % 1 === 0 ? 0 : 1}
            suffix="h"
            icon={Factory}
            footnote="Cumulative logged FFC hours"
          />
          <StatCard
            label="Achievements Logged"
            value={logs.length}
            icon={FileText}
            footnote="Grouped chronologically by month"
          />
          <StatCard
            label="Distinct Skills Applied"
            value={uniqueSkillsCount}
            icon={Sparkles}
            footnote="OT, ERP, networking & safety tags"
          />
        </div>

        {logs.length === 0 ? (
          <EmptyState
            title="No FFC apprenticeship entries yet"
            description="Record what you built, shadowed, or diagnosed at the plant and convert any entry into a polished CV bullet."
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingLog(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add First Entry</span>
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {groupedByMonth.map(([monthKey, group]) => (
              <section key={monthKey} className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="type-h3 text-foreground">{group.label}</h2>
                  <Badge variant="neutral" className="type-mono-num">
                    {group.items.length} entries
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {group.items.map((log) => (
                    <Card key={log.id} variant="interactive">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="type-mono-num text-muted text-xs">{log.date}</span>
                              <Badge variant="accent">{log.plant_unit}</Badge>
                              <span className="type-mono-num text-muted text-xs">{log.hours}h</span>
                            </div>
                            <CardTitle className="mt-1.5">{log.title}</CardTitle>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Edit ${log.title}`}
                              onClick={() => {
                                setEditingLog(log);
                                setDrawerOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Delete ${log.title}`}
                              onClick={() => handleDelete(log)}
                              className="hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="flex flex-col gap-3">
                        <p className="type-body-sm text-secondary">{log.description}</p>

                        {log.impact && (
                          <div className="bg-subtle border-hairline rounded-md border px-3 py-2 text-xs">
                            <span className="text-accent-text font-medium">Impact: </span>
                            <span className="text-foreground">{log.impact}</span>
                          </div>
                        )}

                        {log.skills_used.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {log.skills_used.map((skill) => (
                              <Badge key={skill} variant="neutral">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="border-hairline mt-auto border-t pt-3">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setCvBulletPreview({
                                title: log.title,
                                bullet: convertLogToCvBullet({
                                  title: log.title,
                                  description: log.description,
                                  skillsUsed: log.skills_used,
                                  impact: log.impact,
                                  plantUnit: log.plant_unit,
                                }),
                              })
                            }
                          >
                            <Sparkles className="text-accent h-3.5 w-3.5" aria-hidden="true" />
                            <span>Convert to CV Bullet</span>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </motion.div>

      <ApprenticeshipDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        log={editingLog}
        defaultDateIso={defaultDateIso}
        onSaved={() => router.refresh()}
      />

      <Dialog
        open={cvBulletPreview !== null}
        onOpenChange={(open) => !open && setCvBulletPreview(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>CV Achievement Bullet</DialogTitle>
            <DialogDescription>
              Formatted from &ldquo;{cvBulletPreview?.title}&rdquo; using action verb + task +
              result.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-subtle border-hairline text-foreground rounded-lg border p-4 text-[13px] leading-relaxed">
            {cvBulletPreview?.bullet}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Close
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="primary"
              onClick={() => cvBulletPreview && handleCopyBullet(cvBulletPreview.bullet)}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Bullet</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ApprenticeshipDrawer({
  open,
  onOpenChange,
  log,
  defaultDateIso,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: ApprenticeshipLogItem | null;
  defaultDateIso: string;
  onSaved: () => void;
}) {
  const isEditing = log !== null;
  const [skillsInput, setSkillsInput] = React.useState((log?.skills_used ?? []).join(", "));

  const form = useForm<ApprenticeshipFormValues>({
    resolver: zodResolver(apprenticeshipLogSchema),
    defaultValues: {
      date: log?.date ?? defaultDateIso,
      title: log?.title ?? "",
      description: log?.description ?? "",
      skillsUsed: log?.skills_used ?? [],
      impact: log?.impact ?? "",
      plantUnit: log?.plant_unit ?? "FFC Ammonia / Utilities",
      hours: log?.hours ?? 8,
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        date: log?.date ?? defaultDateIso,
        title: log?.title ?? "",
        description: log?.description ?? "",
        skillsUsed: log?.skills_used ?? [],
        impact: log?.impact ?? "",
        plantUnit: log?.plant_unit ?? "FFC Ammonia / Utilities",
        hours: log?.hours ?? 8,
      });
    }
  }, [open, log, defaultDateIso, form]);

  const [prevLogId, setPrevLogId] = React.useState<string | null>(log?.id ?? null);
  if ((log?.id ?? null) !== prevLogId) {
    setPrevLogId(log?.id ?? null);
    setSkillsInput((log?.skills_used ?? []).join(", "));
  }

  const onSubmit = async (values: ApprenticeshipFormValues) => {
    const skills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const payload = { ...values, skillsUsed: skills };
    const res = isEditing
      ? await updateApprenticeshipEntryAction(log.id, payload)
      : await createApprenticeshipEntryAction(payload);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save apprenticeship entry.");
      return;
    }

    toast.success(isEditing ? "Entry updated" : "Apprenticeship entry logged");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>
              {isEditing ? "Edit Apprenticeship Entry" : "Log Apprenticeship Entry"}
            </DrawerTitle>
            <DrawerDescription>
              Capture plant-floor tasks, skills applied, and measurable impact.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField
              id="al-date"
              label="Date"
              required
              error={form.formState.errors.date?.message}
            >
              <Input id="al-date" type="date" {...form.register("date")} />
            </FormField>

            <FormField
              id="al-unit"
              label="Plant Unit"
              required
              error={form.formState.errors.plantUnit?.message}
            >
              <Input id="al-unit" placeholder="FFC Ammonia" {...form.register("plantUnit")} />
            </FormField>

            <FormField
              id="al-hours"
              label="Hours"
              required
              error={form.formState.errors.hours?.message}
            >
              <Input
                id="al-hours"
                type="number"
                min={0.5}
                max={24}
                step="0.5"
                {...form.register("hours", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            id="al-title"
            label="Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="al-title"
              placeholder="e.g. Mapped DCS alarm escalation to SAP PM tickets"
              error={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <FormField
            id="al-desc"
            label="What I Did (Description)"
            required
            error={form.formState.errors.description?.message}
          >
            <Input
              id="al-desc"
              placeholder="Describe the engineering workflow, system, or troubleshooting..."
              error={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="al-skills"
              label="Skills Used"
              hint="Comma-separated (e.g. SAP PM, DCS, SQL)"
            >
              <Input
                id="al-skills"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="SAP PM, DCS, Networking"
              />
            </FormField>

            <FormField
              id="al-impact"
              label="Impact / Result"
              error={form.formState.errors.impact?.message}
            >
              <Input
                id="al-impact"
                placeholder="e.g. 20% faster shift handover reporting"
                {...form.register("impact")}
              />
            </FormField>
          </div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              {isEditing ? "Save Changes" : "Save Entry"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
