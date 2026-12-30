"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ArrowUpRight, BellRing, Pause, Play, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { careersMonitorSchema } from "@/lib/validations/entities";
import type { CompanyItem } from "@/features/companies/types";
import type { CareersMonitorItem, MonitorStatus } from "@/features/monitors/types";
import {
  createCareersMonitorAction,
  deleteCareersMonitorAction,
  toggleCareersMonitorAction,
} from "@/features/monitors/actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";

type MonitorFormValues = z.input<typeof careersMonitorSchema>;

const STATUS_BADGES: Record<
  MonitorStatus,
  { label: string; variant: "neutral" | "accent" | "warning" | "danger" | "info" }
> = {
  never_checked: { label: "Awaiting First Check", variant: "neutral" },
  unchanged: { label: "No Change", variant: "accent" },
  changed: { label: "Changed — Check Page", variant: "warning" },
  blocked_robots: { label: "Disallowed by robots.txt", variant: "info" },
  blocked_auth: { label: "Login / Bot Protected", variant: "info" },
  error: { label: "Fetch Error", variant: "danger" },
};

interface CareersMonitorPanelProps {
  initialMonitors: CareersMonitorItem[];
  companies: CompanyItem[];
}

export function CareersMonitorPanel({ initialMonitors, companies }: CareersMonitorPanelProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialMonitors);
  const [monitors, setMonitors] = React.useState(initialMonitors);
  if (prevInitial !== initialMonitors) {
    setPrevInitial(initialMonitors);
    setMonitors(initialMonitors);
  }

  const [submitting, setSubmitting] = React.useState(false);

  const form = useForm<MonitorFormValues>({
    resolver: zodResolver(careersMonitorSchema),
    defaultValues: {
      companyName: "",
      careersUrl: "",
      checkIntervalHours: 12,
      enabled: true,
    },
  });

  const companiesWithUrls = React.useMemo(
    () =>
      companies.filter(
        (c) =>
          Boolean(c.careers_page_url) && !monitors.some((m) => m.careers_url === c.careers_page_url)
      ),
    [companies, monitors]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    const res = await createCareersMonitorAction(values);
    setSubmitting(false);

    if (!res.ok || !res.monitor) {
      toast.error(res.error ?? "Unable to add careers monitor.");
      return;
    }

    setMonitors((curr) => [res.monitor!, ...curr]);
    form.reset({
      companyName: "",
      careersUrl: "",
      checkIntervalHours: 12,
      enabled: true,
    });
    toast.success(`Monitoring ${res.monitor.company_name} careers page`);
    router.refresh();
  });

  const handleToggle = async (monitor: CareersMonitorItem) => {
    const nextEnabled = !monitor.enabled;
    setMonitors((curr) =>
      curr.map((m) => (m.id === monitor.id ? { ...m, enabled: nextEnabled } : m))
    );
    const res = await toggleCareersMonitorAction(monitor.id, nextEnabled);
    if (!res.ok) {
      setMonitors((curr) =>
        curr.map((m) => (m.id === monitor.id ? { ...m, enabled: monitor.enabled } : m))
      );
      toast.error(res.error ?? "Unable to update monitor.");
      return;
    }
    toast.info(nextEnabled ? `Resumed ${monitor.company_name}` : `Paused ${monitor.company_name}`);
    router.refresh();
  };

  const handleDelete = async (monitor: CareersMonitorItem) => {
    const prev = monitors;
    setMonitors((curr) => curr.filter((m) => m.id !== monitor.id));
    const res = await deleteCareersMonitorAction(monitor.id);
    if (!res.ok) {
      setMonitors(prev);
      toast.error(res.error ?? "Unable to remove monitor.");
      return;
    }
    toast.info(`Removed monitor for ${monitor.company_name}`);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card padding="default" spotlight={false}>
        <CardHeader className="p-0 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="type-overline text-accent-text">Respectful Change Detector</span>
              <CardTitle className="mt-1">Monitor Company Careers Pages</CardTitle>
              <p className="text-muted mt-1 text-xs">
                Checks public careers pages at most once every 12 or 24 hours, honors{" "}
                <code>robots.txt</code>, blocks private/local SSRF targets, and notifies you in-app
                + via Telegram when visible text changes. No scraping or auto-applying.
              </p>
            </div>
            <Badge variant="accent">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span>SSRF + robots.txt guarded</span>
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <FormField
                id="monitor-company"
                label="Company"
                error={form.formState.errors.companyName?.message}
              >
                <Input
                  id="monitor-company"
                  placeholder="e.g. Fauji Fertilizer Company"
                  {...form.register("companyName")}
                />
              </FormField>
            </div>

            <div className="md:col-span-5">
              <FormField
                id="monitor-url"
                label="Careers Page URL"
                error={form.formState.errors.careersUrl?.message}
              >
                <Input
                  id="monitor-url"
                  type="url"
                  placeholder="https://www.ffc.com.pk/careers/"
                  {...form.register("careersUrl")}
                />
              </FormField>
            </div>

            <div className="md:col-span-2">
              <FormField id="monitor-interval" label="Frequency">
                <Controller
                  control={form.control}
                  name="checkIntervalHours"
                  render={({ field }) => (
                    <Select
                      value={String(field.value ?? 12)}
                      onValueChange={(val) => field.onChange(Number(val))}
                    >
                      <SelectTrigger id="monitor-interval">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="12">Twice daily (12h)</SelectItem>
                        <SelectItem value="24">Once daily (24h)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <div className="flex items-end md:col-span-2">
              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? "Adding..." : "Add Monitor"}</span>
              </Button>
            </div>
          </form>

          {companiesWithUrls.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
              <span className="text-muted text-xs font-medium">Quick fill from your list:</span>
              {companiesWithUrls.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => {
                    form.setValue("companyName", company.name, { shouldValidate: true });
                    form.setValue("careersUrl", company.careers_page_url ?? "", {
                      shouldValidate: true,
                    });
                  }}
                  className="border-hairline bg-subtle hover:bg-elevated text-foreground rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
                >
                  + {company.name}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {monitors.length === 0 ? (
        <EmptyState
          title="No careers pages monitored yet"
          description="Add a company careers page URL above to get an in-app and Telegram alert whenever its visible content changes."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {monitors.map((monitor) => {
            const badge = STATUS_BADGES[monitor.last_status];
            return (
              <Card key={monitor.id} variant="interactive" className="h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{monitor.company_name}</CardTitle>
                      <a
                        href={monitor.careers_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted hover:text-foreground mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs underline-offset-2 hover:underline"
                      >
                        <span className="truncate">{monitor.careers_url}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="neutral">Every {monitor.check_interval_hours}h</Badge>
                    {!monitor.enabled && <Badge variant="neutral">Paused</Badge>}
                    {monitor.last_checked_at && (
                      <span className="text-muted type-mono-num">
                        Checked {format(new Date(monitor.last_checked_at), "MMM d, HH:mm")}
                      </span>
                    )}
                    {monitor.last_changed_at && (
                      <span className="type-mono-num inline-flex items-center gap-1 text-amber-500">
                        <BellRing className="h-3 w-3" aria-hidden="true" />
                        Changed {format(new Date(monitor.last_changed_at), "MMM d")}
                      </span>
                    )}
                  </div>

                  {monitor.last_error ? (
                    <p className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-xs text-rose-400">
                      {monitor.last_error}
                    </p>
                  ) : monitor.last_snapshot ? (
                    <p className="text-muted bg-subtle/60 border-hairline line-clamp-3 rounded-lg border px-3 py-2 text-xs">
                      {monitor.last_snapshot}
                    </p>
                  ) : (
                    <p className="text-muted text-xs">
                      Baseline hash will be captured on the next scheduled cron run.
                    </p>
                  )}

                  <div className="border-hairline mt-auto flex items-center justify-end gap-1.5 border-t pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(monitor)}
                    >
                      {monitor.enabled ? (
                        <>
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resume</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(monitor)}
                      aria-label={`Delete monitor for ${monitor.company_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
