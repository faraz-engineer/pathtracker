"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { ArrowUpRight, Award, FileCheck2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { pageVariants, staggerContainerVariants, staggerItemVariants } from "@/lib/motion";
import { optionalSafeTextSchema } from "@/lib/validations/common";
import { certificationSchema, skillSchema } from "@/lib/validations/entities";
import {
  CERT_STATUS_META,
  SKILL_CATEGORY_LABEL,
  type CertificationItem,
  type SkillCategory,
  type SkillItem,
} from "@/features/skills/types";
import {
  createCertificationAction,
  createSkillAction,
  deleteCertificationAction,
  deleteSkillAction,
  updateCertificationAction,
  updateSkillAction,
} from "@/features/skills/actions";
import { ActivityBarChart, type ActivityDatum } from "@/components/shared/activity-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatCard } from "@/components/shared/stat-card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

type SkillFormValues = z.input<typeof skillSchema>;
const certFormSchema = certificationSchema.extend({
  certificateFileName: optionalSafeTextSchema({ max: 255, label: "Certificate file name" }),
});
type CertFormValues = z.input<typeof certFormSchema>;

interface SkillsWorkspaceProps {
  initialSkills: SkillItem[];
  initialCertifications: CertificationItem[];
}

export function SkillsWorkspace({ initialSkills, initialCertifications }: SkillsWorkspaceProps) {
  const router = useRouter();
  const [prevSkills, setPrevSkills] = React.useState(initialSkills);
  const [skills, setSkills] = React.useState(initialSkills);
  if (prevSkills !== initialSkills) {
    setPrevSkills(initialSkills);
    setSkills(initialSkills);
  }

  const [prevCerts, setPrevCerts] = React.useState(initialCertifications);
  const [certifications, setCertifications] = React.useState(initialCertifications);
  if (prevCerts !== initialCertifications) {
    setPrevCerts(initialCertifications);
    setCertifications(initialCertifications);
  }

  const [skillDrawerOpen, setSkillDrawerOpen] = React.useState(false);
  const [editingSkill, setEditingSkill] = React.useState<SkillItem | null>(null);

  const [certDrawerOpen, setCertDrawerOpen] = React.useState(false);
  const [editingCert, setEditingCert] = React.useState<CertificationItem | null>(null);

  const avgSkillProgress =
    skills.length === 0
      ? 0
      : Math.round(skills.reduce((sum, s) => sum + s.progress, 0) / skills.length);

  const completedCerts = certifications.filter((c) => c.status === "completed").length;

  const categoryChartData: ActivityDatum[] = React.useMemo(() => {
    const categories: SkillCategory[] = [
      "cs_core",
      "enterprise_it",
      "industrial_ot",
      "mto_leadership",
      "international_readiness",
    ];
    return categories.map((cat) => {
      const items = skills.filter((s) => s.category === cat);
      const avg =
        items.length === 0
          ? 0
          : Math.round(items.reduce((sum, s) => sum + s.progress, 0) / items.length);
      return {
        label: SKILL_CATEGORY_LABEL[cat].split(" ")[0] ?? cat,
        primary: avg,
        highlight: avg >= 70,
      };
    });
  }, [skills]);

  const handleDeleteSkill = async (skill: SkillItem) => {
    const prev = skills;
    setSkills((curr) => curr.filter((s) => s.id !== skill.id));
    const res = await deleteSkillAction(skill.id);
    if (!res.ok) {
      setSkills(prev);
      toast.error(res.error ?? "Unable to delete skill.");
      return;
    }
    toast.info(`Deleted skill "${skill.name}"`);
    router.refresh();
  };

  const handleDeleteCert = async (cert: CertificationItem) => {
    const prev = certifications;
    setCertifications((curr) => curr.filter((c) => c.id !== cert.id));
    const res = await deleteCertificationAction(cert.id);
    if (!res.ok) {
      setCertifications(prev);
      toast.error(res.error ?? "Unable to delete certification.");
      return;
    }
    toast.info(`Deleted certification "${cert.name}"`);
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
          overline="Competency & Credentials"
          title="Skills & Certifications"
          description="Track technical proficiency across CS Core, Enterprise IT/ERP, and Industrial OT/SCADA alongside CCNA, ITIL, and cloud certifications."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditingCert(null);
                  setCertDrawerOpen(true);
                }}
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Certification</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingSkill(null);
                  setSkillDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Skill</span>
              </Button>
            </div>
          }
        />

        {/* Stats + Progress Chart */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
            <StatCard
              label="Average Skill Progress"
              value={avgSkillProgress}
              suffix="%"
              icon={Sparkles}
              footnote={`${skills.length} tracked competencies`}
            />
            <StatCard
              label="Certifications Completed"
              value={completedCerts}
              delta={`${certifications.length} total`}
              deltaDirection="flat"
              deltaTone="info"
              icon={Award}
              footnote="CCNA, ITIL Foundation, SAP & more"
            />
          </div>

          <Card className="lg:col-span-7" padding="default">
            <div className="mb-2 flex items-center justify-between">
              <span className="type-overline text-accent-text">Progress by Domain</span>
              <span className="type-mono-num text-muted text-xs">Average %</span>
            </div>
            <ActivityBarChart
              data={categoryChartData}
              primaryLabel="Avg Progress"
              unit="%"
              height={150}
            />
          </Card>
        </div>

        {/* Skills & Certifications Tabs */}
        <Tabs defaultValue="skills">
          <TabsList variant="pill">
            <TabsTrigger value="skills">Skills ({skills.length})</TabsTrigger>
            <TabsTrigger value="certifications">
              Certifications ({certifications.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="skills" className="mt-4">
            {skills.length === 0 ? (
              <EmptyState
                title="No skills tracked yet"
                description="Add core skills like SQL, Power BI, CCNA Networking, SAP PM, or DCS/SCADA to monitor readiness."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setEditingSkill(null);
                      setSkillDrawerOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add First Skill</span>
                  </Button>
                }
              />
            ) : (
              <motion.div
                variants={staggerContainerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {skills.map((skill) => (
                  <motion.div key={skill.id} variants={staggerItemVariants}>
                    <Card variant="interactive">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Badge variant="neutral">{SKILL_CATEGORY_LABEL[skill.category]}</Badge>
                            <CardTitle className="mt-2 truncate">{skill.name}</CardTitle>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Edit ${skill.name}`}
                              onClick={() => {
                                setEditingSkill(skill);
                                setSkillDrawerOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Delete ${skill.name}`}
                              onClick={() => handleDeleteSkill(skill)}
                              className="hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="flex flex-col gap-3">
                        <Progress
                          value={skill.progress}
                          label={`Target Level ${skill.target_level}/5`}
                          showValue
                          tone="accent"
                          size="sm"
                        />

                        {skill.evidence_url && (
                          <a
                            href={skill.evidence_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent-text inline-flex items-center gap-1 text-xs font-medium hover:underline"
                          >
                            <span>View Evidence</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </TabsContent>

          <TabsContent value="certifications" className="mt-4">
            {certifications.length === 0 ? (
              <EmptyState
                title="No certifications tracked yet"
                description="Track CCNA, ITIL 4 Foundation, Power BI Data Analyst, or OT Security credentials with target dates and costs."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setEditingCert(null);
                      setCertDrawerOpen(true);
                    }}
                  >
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Certification</span>
                  </Button>
                }
              />
            ) : (
              <motion.div
                variants={staggerContainerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
              >
                {certifications.map((cert) => {
                  const meta = CERT_STATUS_META[cert.status];
                  return (
                    <motion.div key={cert.id} variants={staggerItemVariants}>
                      <Card variant="interactive">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Badge variant={meta.tone} dot>
                                {meta.label}
                              </Badge>
                              <CardTitle className="mt-2 truncate">{cert.name}</CardTitle>
                              <p className="text-muted mt-0.5 text-xs">{cert.provider}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Edit ${cert.name}`}
                                onClick={() => {
                                  setEditingCert(cert);
                                  setCertDrawerOpen(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={`Delete ${cert.name}`}
                                onClick={() => handleDeleteCert(cert)}
                                className="hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="flex flex-col gap-2 text-xs">
                          <div className="text-muted flex items-center justify-between">
                            <span>Target Date</span>
                            <span className="type-mono-num text-foreground">
                              {cert.target_date ?? "Flexible"}
                            </span>
                          </div>
                          <div className="text-muted flex items-center justify-between">
                            <span>Estimated Cost</span>
                            <span className="type-mono-num text-foreground">
                              {cert.cost.toLocaleString("en-US")} {cert.currency}
                            </span>
                          </div>
                          {cert.certificate_file_name && (
                            <div className="bg-subtle border-hairline mt-1 flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]">
                              <FileCheck2 className="text-accent h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{cert.certificate_file_name}</span>
                            </div>
                          )}
                          {cert.credential_url && (
                            <a
                              href={cert.credential_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent-text mt-1 inline-flex items-center gap-1 font-medium hover:underline"
                            >
                              <span>Verify Credential</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </TabsContent>
        </Tabs>
      </motion.div>

      <SkillDrawer
        open={skillDrawerOpen}
        onOpenChange={setSkillDrawerOpen}
        skill={editingSkill}
        onSaved={() => router.refresh()}
      />

      <CertificationDrawer
        open={certDrawerOpen}
        onOpenChange={setCertDrawerOpen}
        cert={editingCert}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function SkillDrawer({
  open,
  onOpenChange,
  skill,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skill: SkillItem | null;
  onSaved: () => void;
}) {
  const isEditing = skill !== null;
  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: skill?.name ?? "",
      category: skill?.category ?? "cs_core",
      targetLevel: skill?.target_level ?? 4,
      progress: skill?.progress ?? 40,
      evidenceUrl: skill?.evidence_url ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: skill?.name ?? "",
        category: skill?.category ?? "cs_core",
        targetLevel: skill?.target_level ?? 4,
        progress: skill?.progress ?? 40,
        evidenceUrl: skill?.evidence_url ?? "",
      });
    }
  }, [open, skill, form]);

  const onSubmit = async (values: SkillFormValues) => {
    const res = isEditing
      ? await updateSkillAction(skill.id, values)
      : await createSkillAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save skill.");
      return;
    }

    toast.success(isEditing ? "Skill updated" : "Skill added");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Skill" : "Add Skill"}</DrawerTitle>
            <DrawerDescription>
              Set a target proficiency level (1–5) and track completion percentage.
            </DrawerDescription>
          </DrawerHeader>

          <FormField
            id="sk-name"
            label="Skill Name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="sk-name"
              placeholder="e.g. SQL & Power BI"
              error={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField id="sk-category" label="Domain" required>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="sk-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cs_core">CS Core</SelectItem>
                      <SelectItem value="enterprise_it">Enterprise IT / ERP</SelectItem>
                      <SelectItem value="industrial_ot">Industrial OT / SCADA</SelectItem>
                      <SelectItem value="mto_leadership">MTO Leadership</SelectItem>
                      <SelectItem value="international_readiness">International</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="sk-level"
              label="Target Level (1–5)"
              required
              error={form.formState.errors.targetLevel?.message}
            >
              <Input
                id="sk-level"
                type="number"
                min={1}
                max={5}
                {...form.register("targetLevel", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="sk-progress"
              label="Progress (%)"
              required
              error={form.formState.errors.progress?.message}
            >
              <Input
                id="sk-progress"
                type="number"
                min={0}
                max={100}
                {...form.register("progress", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            id="sk-url"
            label="Evidence URL"
            error={form.formState.errors.evidenceUrl?.message}
          >
            <Input
              id="sk-url"
              type="url"
              placeholder="https://github.com/..."
              {...form.register("evidenceUrl")}
            />
          </FormField>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              {isEditing ? "Save Changes" : "Add Skill"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function CertificationDrawer({
  open,
  onOpenChange,
  cert,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cert: CertificationItem | null;
  onSaved: () => void;
}) {
  const isEditing = cert !== null;
  const form = useForm<CertFormValues>({
    resolver: zodResolver(certFormSchema),
    defaultValues: {
      name: cert?.name ?? "",
      provider: cert?.provider ?? "",
      status: cert?.status ?? "planned",
      targetDate: cert?.target_date ?? "",
      cost: cert?.cost ?? 0,
      currency: cert?.currency ?? "USD",
      credentialUrl: cert?.credential_url ?? "",
      certificateFileName: cert?.certificate_file_name ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        name: cert?.name ?? "",
        provider: cert?.provider ?? "",
        status: cert?.status ?? "planned",
        targetDate: cert?.target_date ?? "",
        cost: cert?.cost ?? 0,
        currency: cert?.currency ?? "USD",
        credentialUrl: cert?.credential_url ?? "",
        certificateFileName: cert?.certificate_file_name ?? "",
      });
    }
  }, [open, cert, form]);

  const onSubmit = async (values: CertFormValues) => {
    const res = isEditing
      ? await updateCertificationAction(cert.id, values)
      : await createCertificationAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save certification.");
      return;
    }

    toast.success(isEditing ? "Certification updated" : "Certification added");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Certification" : "Add Certification"}</DrawerTitle>
            <DrawerDescription>
              Track exam cost, target date, and certificate file metadata.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="cert-name"
              label="Certification Name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="cert-name"
                placeholder="e.g. CCNA 200-301"
                error={Boolean(form.formState.errors.name)}
                {...form.register("name")}
              />
            </FormField>

            <FormField
              id="cert-provider"
              label="Provider"
              required
              error={form.formState.errors.provider?.message}
            >
              <Input
                id="cert-provider"
                placeholder="e.g. Cisco / AXELOS"
                error={Boolean(form.formState.errors.provider)}
                {...form.register("provider")}
              />
            </FormField>

            <FormField id="cert-status" label="Status">
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value ?? "planned"} onValueChange={field.onChange}>
                    <SelectTrigger id="cert-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="cert-date"
              label="Target Date"
              error={form.formState.errors.targetDate?.message}
            >
              <Input id="cert-date" type="date" {...form.register("targetDate")} />
            </FormField>

            <FormField id="cert-cost" label="Cost" error={form.formState.errors.cost?.message}>
              <Input
                id="cert-cost"
                type="number"
                min={0}
                step="0.01"
                {...form.register("cost", { valueAsNumber: true })}
              />
            </FormField>

            <FormField id="cert-currency" label="Currency">
              <Controller
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value ?? "USD"} onValueChange={field.onChange}>
                    <SelectTrigger id="cert-currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="PKR">PKR</SelectItem>
                      <SelectItem value="AED">AED</SelectItem>
                      <SelectItem value="SAR">SAR</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="cert-file"
              label="Certificate File Name (Metadata)"
              hint="Indexed in your private Documents vault"
            >
              <Input
                id="cert-file"
                placeholder="e.g. CCNA_Faraz_2027.pdf"
                {...form.register("certificateFileName")}
              />
            </FormField>

            <FormField
              id="cert-url"
              label="Credential URL"
              error={form.formState.errors.credentialUrl?.message}
            >
              <Input
                id="cert-url"
                type="url"
                placeholder="https://credly.com/..."
                {...form.register("credentialUrl")}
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
              {isEditing ? "Save Changes" : "Add Certification"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
