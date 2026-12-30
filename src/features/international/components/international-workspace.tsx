"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Globe2, Languages, Pencil, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { pageVariants } from "@/lib/motion";
import {
  INTERNATIONAL_COUNTRIES,
  type InternationalCountry,
  type InternationalCountryPlan,
  type InternationalJobMatch,
} from "@/features/international/types";
import { updateInternationalCountryAction } from "@/features/international/actions";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

interface InternationalWorkspaceProps {
  initialPlans: InternationalCountryPlan[];
  matchingJobs: InternationalJobMatch[];
}

export function InternationalWorkspace({
  initialPlans,
  matchingJobs,
}: InternationalWorkspaceProps) {
  const router = useRouter();
  const [prevPlans, setPrevPlans] = React.useState(initialPlans);
  const [plans, setPlans] = React.useState(initialPlans);
  if (prevPlans !== initialPlans) {
    setPrevPlans(initialPlans);
    setPlans(initialPlans);
  }

  const [countryFilter, setCountryFilter] = React.useState<"all" | InternationalCountry>("all");
  const [editingPlan, setEditingPlan] = React.useState<InternationalCountryPlan | null>(null);

  const visiblePlans = React.useMemo(() => {
    if (countryFilter === "all") return plans;
    return plans.filter((p) => p.country === countryFilter);
  }, [plans, countryFilter]);

  const handleToggleChecklistItem = async (plan: InternationalCountryPlan, itemId: string) => {
    const nextChecklist = plan.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );

    const prev = plans;
    setPlans((curr) =>
      curr.map((p) => (p.id === plan.id ? { ...p, checklist: nextChecklist } : p))
    );

    const res = await updateInternationalCountryAction(plan.id, {
      country: plan.country,
      visaNotes: plan.visa_notes,
      languageToLearn: plan.language_to_learn,
      relevantCertifications: plan.relevant_certifications,
      checklist: nextChecklist,
      notes: plan.notes,
    });

    if (!res.ok) {
      setPlans(prev);
      toast.error(res.error ?? "Unable to update checklist.");
      return;
    }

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
          overline="Secondary Track"
          title="International Graduate Readiness"
          description="Country-specific visa pathways, language targets, relevant certifications, and active job postings across UAE, Qatar, Saudi Arabia, Turkey, and China."
          action={
            <Button asChild variant="secondary">
              <Link href="/jobs">
                <span>Add Intl Job</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {/* Country Filter Bar */}
        <div className="overflow-x-auto">
          <Tabs
            value={countryFilter}
            onValueChange={(v) => setCountryFilter(v as "all" | InternationalCountry)}
          >
            <TabsList variant="pill">
              <TabsTrigger value="all">All Countries (5)</TabsTrigger>
              {INTERNATIONAL_COUNTRIES.map((country) => (
                <TabsTrigger key={country} value={country}>
                  {country}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {visiblePlans.length === 0 ? (
          <EmptyState
            title="No country readiness plans found"
            description="Sign in with a configured Supabase project to load your 5-country graduate readiness checklists."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visiblePlans.map((plan) => {
              const doneCount = plan.checklist.filter((c) => c.done).length;
              const pct =
                plan.checklist.length === 0
                  ? 0
                  : Math.round((doneCount / plan.checklist.length) * 100);
              const countryJobs = matchingJobs.filter((j) => j.country === plan.country);

              return (
                <Card key={plan.id} variant="interactive">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="bg-info-soft border-info-border text-info flex h-8 w-8 items-center justify-center rounded-md border">
                          <Globe2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <CardTitle>{plan.country}</CardTitle>
                          <p className="text-muted text-xs">
                            {doneCount}/{plan.checklist.length} checklist items complete
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Edit ${plan.country} checklist`}
                        onClick={() => setEditingPlan(plan)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-4 text-xs">
                    <Progress value={pct} showValue tone="info" size="sm" />

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="bg-subtle border-hairline rounded-md border p-2.5">
                        <span className="text-muted flex items-center gap-1 text-[10px] font-medium uppercase">
                          <Languages className="h-3 w-3" aria-hidden="true" />
                          <span>Language</span>
                        </span>
                        <p className="text-foreground mt-1 font-medium">
                          {plan.language_to_learn || "English"}
                        </p>
                      </div>

                      <div className="bg-subtle border-hairline rounded-md border p-2.5">
                        <span className="text-muted flex items-center gap-1 text-[10px] font-medium uppercase">
                          <Shield className="h-3 w-3" aria-hidden="true" />
                          <span>Tracked Roles</span>
                        </span>
                        <p className="type-mono-num text-foreground mt-1 font-medium">
                          {countryJobs.length} open/saved
                        </p>
                      </div>
                    </div>

                    {plan.visa_notes && (
                      <div>
                        <span className="type-overline text-muted">Visa &amp; Attestation</span>
                        <p className="text-secondary mt-0.5 leading-relaxed">{plan.visa_notes}</p>
                      </div>
                    )}

                    {plan.relevant_certifications.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {plan.relevant_certifications.map((cert) => (
                          <Badge key={cert} variant="neutral">
                            {cert}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {/* Interactive Checklist */}
                    <div className="border-hairline flex flex-col gap-1.5 border-t pt-3">
                      <span className="type-overline text-muted">Readiness Checklist</span>
                      {plan.checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleToggleChecklistItem(plan, item.id)}
                          className="group flex cursor-pointer items-start gap-2.5 py-1 text-left"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                              item.done
                                ? "bg-accent border-accent text-accent-fg"
                                : "border-border-strong bg-surface group-hover:border-accent"
                            )}
                          >
                            {item.done && <Check className="h-3 w-3 stroke-[2.5]" />}
                          </span>
                          <span
                            className={cn(
                              "leading-snug",
                              item.done ? "text-muted line-through" : "text-foreground"
                            )}
                          >
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    {countryJobs.length > 0 && (
                      <div className="border-hairline flex flex-col gap-1.5 border-t pt-3">
                        <span className="type-overline text-muted">Matching Jobs</span>
                        {countryJobs.map((job) => (
                          <div key={job.id} className="flex items-center justify-between gap-2">
                            <span className="text-foreground truncate">
                              {job.company} — {job.title}
                            </span>
                            <span className="type-mono-num text-muted shrink-0 text-[11px]">
                              {job.deadline ?? "Open"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </motion.div>

      <EditCountryDrawer
        plan={editingPlan}
        onClose={() => setEditingPlan(null)}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function EditCountryDrawer({
  plan,
  onClose,
  onSaved,
}: {
  plan: InternationalCountryPlan | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [prevId, setPrevId] = React.useState<string | null>(plan?.id ?? null);
  const [visaNotes, setVisaNotes] = React.useState(plan?.visa_notes ?? "");
  const [language, setLanguage] = React.useState(plan?.language_to_learn ?? "");
  const [certsInput, setCertsInput] = React.useState(
    (plan?.relevant_certifications ?? []).join(", ")
  );
  const [notes, setNotes] = React.useState(plan?.notes ?? "");
  const [saving, setSaving] = React.useState(false);

  if ((plan?.id ?? null) !== prevId) {
    setPrevId(plan?.id ?? null);
    setVisaNotes(plan?.visa_notes ?? "");
    setLanguage(plan?.language_to_learn ?? "");
    setCertsInput((plan?.relevant_certifications ?? []).join(", "));
    setNotes(plan?.notes ?? "");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;

    const certs = certsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    setSaving(true);
    const res = await updateInternationalCountryAction(plan.id, {
      country: plan.country,
      visaNotes,
      languageToLearn: language,
      relevantCertifications: certs,
      checklist: plan.checklist,
      notes,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save country notes.");
      return;
    }

    toast.success(`${plan.country} readiness updated`);
    onClose();
    onSaved();
  };

  return (
    <Drawer open={plan !== null} onOpenChange={(open) => !open && onClose()} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        {plan && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <DrawerHeader>
              <DrawerTitle>Edit {plan.country} Readiness</DrawerTitle>
              <DrawerDescription>
                Update visa requirements, target language, and certifications.
              </DrawerDescription>
            </DrawerHeader>

            <FormField id="intl-lang" label="Language to Learn">
              <Input
                id="intl-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              />
            </FormField>

            <FormField id="intl-visa" label="Visa & Attestation Notes">
              <Input
                id="intl-visa"
                value={visaNotes}
                onChange={(e) => setVisaNotes(e.target.value)}
              />
            </FormField>

            <FormField id="intl-certs" label="Relevant Certifications (comma-separated)">
              <Input
                id="intl-certs"
                value={certsInput}
                onChange={(e) => setCertsInput(e.target.value)}
              />
            </FormField>

            <FormField id="intl-notes" label="Notes">
              <Input id="intl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </FormField>

            <DrawerFooter>
              <DrawerClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DrawerClose>
              <Button type="submit" variant="primary" loading={saving}>
                Save Changes
              </Button>
            </DrawerFooter>
          </form>
        )}
      </DrawerContent>
    </Drawer>
  );
}
