export type SkillCategory =
  "cs_core" | "enterprise_it" | "industrial_ot" | "mto_leadership" | "international_readiness";

export type CertificationStatus = "planned" | "in_progress" | "completed" | "expired";

export interface SkillItem {
  id: string;
  user_id: string;
  name: string;
  category: SkillCategory;
  target_level: number;
  progress: number;
  evidence_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificationItem {
  id: string;
  user_id: string;
  name: string;
  provider: string;
  status: CertificationStatus;
  target_date: string | null;
  cost: number;
  currency: "PKR" | "USD" | "AED" | "SAR" | "QAR" | "EUR" | "TRY" | "CNY";
  credential_url: string | null;
  certificate_file_name: string | null;
  created_at: string;
  updated_at: string;
}

export const SKILL_CATEGORY_LABEL: Record<SkillCategory, string> = {
  cs_core: "CS Core",
  enterprise_it: "Enterprise IT / ERP",
  industrial_ot: "Industrial OT / SCADA",
  mto_leadership: "MTO Leadership",
  international_readiness: "International",
};

export const CERT_STATUS_META: Record<
  CertificationStatus,
  { label: string; tone: "neutral" | "info" | "accent" | "danger" }
> = {
  planned: { label: "Planned", tone: "neutral" },
  in_progress: { label: "In Progress", tone: "info" },
  completed: { label: "Completed", tone: "accent" },
  expired: { label: "Expired", tone: "danger" },
};
