"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CalendarRange,
  LayoutGrid,
  Pencil,
  Plus,
  Radar,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { pageVariants, staggerContainerVariants, staggerItemVariants } from "@/lib/motion";
import { companySchema } from "@/lib/validations/entities";
import { MONTH_LABELS, type CompanyItem } from "@/features/companies/types";
import type { CareersMonitorItem } from "@/features/monitors/types";
import { CareersMonitorPanel } from "@/features/monitors/components/careers-monitor-panel";
import {
  createCompanyAction,
  deleteCompanyAction,
  updateCompanyAction,
} from "@/features/companies/actions";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

type CompanyFormValues = z.input<typeof companySchema>;

interface CompaniesWorkspaceProps {
  initialCompanies: CompanyItem[];
  initialMonitors?: CareersMonitorItem[];
}

export function CompaniesWorkspace({
  initialCompanies,
  initialMonitors = [],
}: CompaniesWorkspaceProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialCompanies);
  const [companies, setCompanies] = React.useState(initialCompanies);
  if (prevInitial !== initialCompanies) {
    setPrevInitial(initialCompanies);
    setCompanies(initialCompanies);
  }

  const [viewMode, setViewMode] = React.useState<"cards" | "calendar" | "monitor">("cards");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingCompany, setEditingCompany] = React.useState<CompanyItem | null>(null);

  const handleDelete = async (company: CompanyItem) => {
    const prev = companies;
    setCompanies((curr) => curr.filter((c) => c.id !== company.id));
    const res = await deleteCompanyAction(company.id);
    if (!res.ok) {
      setCompanies(prev);
      toast.error(res.error ?? "Unable to delete company.");
      return;
    }
    toast.info(`Removed ${company.name}`);
    router.refresh();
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
          overline="Target Employers"
          title="Companies & Hiring Windows"
          description="Track eligibility requirements, CGPA cutoffs, age limits, test patterns, and typical annual hiring windows for Pakistani MTO & graduate employers."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={viewMode}
                onValueChange={(v) => setViewMode(v as "cards" | "calendar" | "monitor")}
              >
                <TabsList variant="pill">
                  <TabsTrigger value="cards">
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cards</span>
                  </TabsTrigger>
                  <TabsTrigger value="calendar">
                    <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hiring Calendar</span>
                  </TabsTrigger>
                  <TabsTrigger value="monitor">
                    <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Careers Monitor</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingCompany(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Company</span>
              </Button>
            </div>
          }
        />

        {viewMode === "monitor" ? (
          <CareersMonitorPanel initialMonitors={initialMonitors} companies={companies} />
        ) : companies.length === 0 ? (
          <EmptyState
            title="No target companies yet"
            description="Add FFC, Fatima Fertilizer, HUBCO, PARCO, or international graduate employers to track eligibility and hiring months."
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingCompany(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Company</span>
              </Button>
            }
          />
        ) : viewMode === "calendar" ? (
          <Card padding="default" spotlight={false}>
            <CardHeader className="p-0 pb-4">
              <span className="type-overline text-accent-text">Annual Intake Matrix</span>
              <CardTitle>Typical Hiring Window Calendar</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-hairline border-b">
                    <th className="type-overline text-muted py-2.5 pr-4">Company</th>
                    {MONTH_LABELS.map((month) => (
                      <th
                        key={month}
                        className="type-overline text-muted px-1.5 py-2.5 text-center"
                      >
                        {month}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {companies.map((company) => (
                    <tr key={company.id} className="hover:bg-subtle/40">
                      <td className="py-3 pr-4">
                        <div className="flex flex-col">
                          <span className="text-foreground text-xs font-semibold">
                            {company.name}
                          </span>
                          <span className="type-mono-num text-muted text-[10px]">
                            {company.typical_hiring_months || "Variable"}
                          </span>
                        </div>
                      </td>
                      {MONTH_LABELS.map((month, idx) => {
                        const active = company.hiring_months.includes(idx + 1);
                        return (
                          <td key={month} className="px-1 py-3 text-center">
                            <div
                              title={active ? `${company.name} typically hires in ${month}` : month}
                              className={cn(
                                "mx-auto h-6 w-full max-w-[44px] rounded-[5px] border transition-colors",
                                active
                                  ? "bg-accent-soft border-accent-border"
                                  : "bg-subtle/40 border-hairline/50"
                              )}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="initial"
            animate="animate"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {companies.map((company) => (
              <motion.div key={company.id} variants={staggerItemVariants}>
                <Card variant="interactive" className="h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={company.track === "pakistan_mto" ? "accent" : "info"} dot>
                            {company.track === "pakistan_mto" ? "Pakistan MTO" : "International"}
                          </Badge>
                          <Badge variant="neutral">{company.country}</Badge>
                          {company.sector && <Badge variant="outline">{company.sector}</Badge>}
                        </div>
                        <CardTitle className="mt-2 flex items-center gap-2">
                          <Building2 className="text-muted h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{company.name}</span>
                        </CardTitle>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit ${company.name}`}
                          onClick={() => {
                            setEditingCompany(company);
                            setDrawerOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Delete ${company.name}`}
                          onClick={() => handleDelete(company)}
                          className="hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-subtle border-hairline rounded-md border p-2">
                        <span className="text-muted block text-[10px]">Min CGPA</span>
                        <span className="type-mono-num text-foreground font-semibold">
                          {company.cgpa_requirement !== null
                            ? company.cgpa_requirement.toFixed(2)
                            : "—"}
                        </span>
                      </div>
                      <div className="bg-subtle border-hairline rounded-md border p-2">
                        <span className="text-muted block text-[10px]">Age Limit</span>
                        <span className="type-mono-num text-foreground font-semibold">
                          {company.age_limit ? `<= ${company.age_limit}` : "—"}
                        </span>
                      </div>
                      <div className="bg-subtle border-hairline rounded-md border p-2">
                        <span className="text-muted block text-[10px]">Hiring Window</span>
                        <span className="type-mono-num text-foreground truncate font-semibold">
                          {company.typical_hiring_months || "—"}
                        </span>
                      </div>
                    </div>

                    {company.eligibility_notes && (
                      <div>
                        <span className="type-overline text-muted">Eligibility</span>
                        <p className="text-secondary mt-0.5 leading-relaxed">
                          {company.eligibility_notes}
                        </p>
                      </div>
                    )}

                    {company.test_pattern && (
                      <div>
                        <span className="type-overline text-muted">Test Pattern</span>
                        <p className="text-secondary mt-0.5 leading-relaxed">
                          {company.test_pattern}
                        </p>
                      </div>
                    )}

                    {company.notes && (
                      <div className="bg-subtle/70 border-hairline rounded-md border px-3 py-2">
                        <span className="text-accent-text font-medium">My Notes: </span>
                        <span className="text-foreground">{company.notes}</span>
                      </div>
                    )}

                    {company.careers_page_url && (
                      <div className="border-hairline mt-auto border-t pt-2.5">
                        <a
                          href={company.careers_page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-text inline-flex items-center gap-1 font-medium hover:underline"
                        >
                          <span>Careers Page</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>

      <CompanyDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        company={editingCompany}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function CompanyDrawer({
  open,
  onOpenChange,
  company,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: CompanyItem | null;
  onSaved: () => void;
}) {
  const isEditing = company !== null;
  const [selectedMonths, setSelectedMonths] = React.useState<number[]>(
    company?.hiring_months ?? [9, 10, 11]
  );

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: company?.name ?? "",
      track: company?.track ?? "pakistan_mto",
      country: company?.country ?? "Pakistan",
      sector: company?.sector ?? "",
      eligibilityNotes: company?.eligibility_notes ?? "",
      cgpaRequirement: company?.cgpa_requirement ?? 3.0,
      ageLimit: company?.age_limit ?? 26,
      typicalHiringMonths: company?.typical_hiring_months ?? "",
      hiringMonths: company?.hiring_months ?? [9, 10, 11],
      testPattern: company?.test_pattern ?? "",
      notes: company?.notes ?? "",
      careersPageUrl: company?.careers_page_url ?? "",
      priority: company?.priority ?? 2,
    },
  });

  const [prevId, setPrevId] = React.useState<string | null>(company?.id ?? null);
  if ((company?.id ?? null) !== prevId) {
    setPrevId(company?.id ?? null);
    setSelectedMonths(company?.hiring_months ?? [9, 10, 11]);
  }

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: company?.name ?? "",
        track: company?.track ?? "pakistan_mto",
        country: company?.country ?? "Pakistan",
        sector: company?.sector ?? "",
        eligibilityNotes: company?.eligibility_notes ?? "",
        cgpaRequirement: company?.cgpa_requirement ?? 3.0,
        ageLimit: company?.age_limit ?? 26,
        typicalHiringMonths: company?.typical_hiring_months ?? "",
        hiringMonths: company?.hiring_months ?? [9, 10, 11],
        testPattern: company?.test_pattern ?? "",
        notes: company?.notes ?? "",
        careersPageUrl: company?.careers_page_url ?? "",
        priority: company?.priority ?? 2,
      });
    }
  }, [open, company, form]);

  const toggleMonth = (monthNum: number) => {
    setSelectedMonths((prev) =>
      prev.includes(monthNum)
        ? prev.filter((m) => m !== monthNum)
        : [...prev, monthNum].sort((a, b) => a - b)
    );
  };

  const onSubmit = async (values: CompanyFormValues) => {
    const payload = { ...values, hiringMonths: selectedMonths };
    const res = isEditing
      ? await updateCompanyAction(company.id, payload)
      : await createCompanyAction(payload);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save company.");
      return;
    }

    toast.success(isEditing ? "Company updated" : "Company added");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-2xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Company" : "Add Target Company"}</DrawerTitle>
            <DrawerDescription>
              Store eligibility cutoffs, test patterns, careers URL, and hiring window months.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="co-name"
              label="Company Name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="co-name"
                placeholder="e.g. Engro / Lucky / ADNOC"
                error={Boolean(form.formState.errors.name)}
                {...form.register("name")}
              />
            </FormField>

            <FormField id="co-track" label="Track" required>
              <Controller
                control={form.control}
                name="track"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="co-track">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pakistan_mto">Pakistan IT MTO</SelectItem>
                      <SelectItem value="international_graduate">International Graduate</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="co-country" label="Country" required>
              <Input id="co-country" {...form.register("country")} />
            </FormField>

            <FormField id="co-sector" label="Sector">
              <Input
                id="co-sector"
                placeholder="Energy, Fertilizer, Tech..."
                {...form.register("sector")}
              />
            </FormField>

            <FormField id="co-cgpa" label="Min CGPA">
              <Input
                id="co-cgpa"
                type="number"
                min={0}
                max={4}
                step="0.05"
                {...form.register("cgpaRequirement", {
                  setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                })}
              />
            </FormField>

            <FormField id="co-age" label="Age Limit">
              <Input
                id="co-age"
                type="number"
                min={16}
                max={65}
                {...form.register("ageLimit", {
                  setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                })}
              />
            </FormField>

            <FormField id="co-window" label="Typical Hiring Months Label">
              <Input
                id="co-window"
                placeholder="e.g. Sep – Nov"
                {...form.register("typicalHiringMonths")}
              />
            </FormField>

            <FormField
              id="co-url"
              label="Careers Page URL"
              error={form.formState.errors.careersPageUrl?.message}
            >
              <Input
                id="co-url"
                type="url"
                placeholder="https://..."
                {...form.register("careersPageUrl")}
              />
            </FormField>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="type-label text-foreground">Calendar Months</span>
            <div className="flex flex-wrap gap-1.5">
              {MONTH_LABELS.map((label, idx) => {
                const m = idx + 1;
                const active = selectedMonths.includes(m);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleMonth(m)}
                    className={cn(
                      "cursor-pointer rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "bg-accent-soft border-accent-border text-accent-soft-fg"
                        : "bg-surface border-hairline text-muted hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <FormField id="co-elig" label="Eligibility Notes">
            <Input
              id="co-elig"
              placeholder="Degree, CGPA, and experience criteria..."
              {...form.register("eligibilityNotes")}
            />
          </FormField>

          <FormField id="co-test" label="Test Pattern">
            <Input
              id="co-test"
              placeholder="Aptitude sections, technical assessment, panel rounds..."
              {...form.register("testPattern")}
            />
          </FormField>

          <FormField id="co-notes" label="My Notes">
            <Input
              id="co-notes"
              placeholder="Personal prep strategy or contacts..."
              {...form.register("notes")}
            />
          </FormField>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              {isEditing ? "Save Changes" : "Add Company"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
