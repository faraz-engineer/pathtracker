export const INTERNATIONAL_COUNTRIES = ["UAE", "Qatar", "Saudi Arabia", "Turkey", "China"] as const;

export type InternationalCountry = (typeof INTERNATIONAL_COUNTRIES)[number];

export interface CountryChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface InternationalCountryPlan {
  id: string;
  user_id: string;
  country: InternationalCountry;
  visa_notes: string;
  language_to_learn: string;
  relevant_certifications: string[];
  checklist: CountryChecklistItem[];
  notes: string;
  updated_at: string;
}

export interface InternationalJobMatch {
  id: string;
  company: string;
  title: string;
  country: string;
  deadline: string | null;
  url: string | null;
}

export const INITIAL_INTERNATIONAL_SEED: ReadonlyArray<{
  country: InternationalCountry;
  visa_notes: string;
  language_to_learn: string;
  relevant_certifications: string[];
  checklist: CountryChecklistItem[];
  notes: string;
}> = [
  {
    country: "UAE",
    visa_notes:
      "Employer-sponsored Employment Visa or UAE Golden Visa (for high GPA graduates). Degree attestation via HEC Pakistan + MOFA + UAE Embassy required.",
    language_to_learn: "English (Fluent) · Basic Arabic",
    relevant_certifications: ["CCNA", "ITIL 4 Foundation", "AWS / Azure Fundamentals"],
    checklist: [
      {
        id: "uae-1",
        label: "Attest BS CS degree & transcript (HEC + MOFA + UAE Embassy)",
        done: false,
      },
      {
        id: "uae-2",
        label: "Prepare ATS CV tailored for ADNOC, e&, and Dubai enterprise IT",
        done: false,
      },
      { id: "uae-3", label: "Verify IELTS >= 6.5 or English proficiency letter", done: false },
    ],
    notes: "Strong demand for IT/OT engineers in Abu Dhabi energy & industrial sectors.",
  },
  {
    country: "Qatar",
    visa_notes:
      "Employer-sponsored work residence permit (QatarEnergy, Ooredoo, banking/energy IT). Police clearance + HEC/MOFA degree attestation required.",
    language_to_learn: "English (Fluent) · Basic Arabic",
    relevant_certifications: ["CCNA", "IEC 62443 / OT Security", "ITIL 4 Foundation"],
    checklist: [
      { id: "qa-1", label: "Complete HEC & MOFA attestation checklist", done: false },
      { id: "qa-2", label: "Track QatarEnergy graduate IT development openings", done: false },
    ],
    notes: "High overlap with FFC ammonia/fertilizer plant OT & ERP experience.",
  },
  {
    country: "Saudi Arabia",
    visa_notes:
      "Employer-sponsored Iqama / Work Visa (Saudi Aramco, SABIC, Ma'aden, NEOM). Degree attestation + Saudi Cultural Mission verification required.",
    language_to_learn: "English (Fluent) · Conversational Arabic",
    relevant_certifications: ["CCNA", "SAP Fundamentals", "OT Security"],
    checklist: [
      { id: "sa-1", label: "Prepare HEC + MOFA + Saudi Cultural Attaché degree docs", done: false },
      { id: "sa-2", label: "Monitor SABIC & Aramco early-career IT programs", done: false },
    ],
    notes: "Vision 2030 industrial digitalization prioritizes SAP + ICS/SCADA skills.",
  },
  {
    country: "Turkey",
    visa_notes:
      "Work permit sponsored by Turkish employer or Türkiye Scholarships / graduate route. Apostille / embassy degree equivalence (Denklik) helpful.",
    language_to_learn: "English · Elementary Turkish (A1–A2)",
    relevant_certifications: ["CCNA", "SQL / Power BI", "AWS Solutions Architect"],
    checklist: [
      {
        id: "tr-1",
        label: "Learn basic Turkish (A1) for daily & workplace integration",
        done: false,
      },
      {
        id: "tr-2",
        label: "Prepare GitHub portfolio & English-taught tech company list",
        done: false,
      },
    ],
    notes: "Istanbul & Ankara tech hubs offer competitive graduate engineering roles.",
  },
  {
    country: "China",
    visa_notes:
      "Z-Visa (Work) typically requires bachelor's degree + 2 years post-grad experience OR top-graduate / CSC master's-to-work pathway.",
    language_to_learn: "English · Mandarin Chinese (HSK 2–3)",
    relevant_certifications: ["HSK Level 2/3", "CCNA", "Cloud / Data Engineering"],
    checklist: [
      {
        id: "cn-1",
        label: "Evaluate CSC / English-taught CS Master's vs direct Z-Visa rules",
        done: false,
      },
      { id: "cn-2", label: "Build foundational Mandarin (HSK 1–2) vocabulary", done: false },
    ],
    notes: "Consider CSC Master's or Huawei/industrial tech graduate pipelines.",
  },
];
