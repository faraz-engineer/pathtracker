export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export interface CompanyItem {
  id: string;
  user_id: string;
  name: string;
  track: "pakistan_mto" | "international_graduate";
  country: string;
  sector: string;
  eligibility_notes: string;
  cgpa_requirement: number | null;
  age_limit: number | null;
  typical_hiring_months: string;
  hiring_months: number[];
  test_pattern: string;
  notes: string;
  careers_page_url: string | null;
  priority: number;
  created_at: string;
  updated_at: string;
}

export const INITIAL_COMPANIES_SEED = [
  {
    name: "Fauji Fertilizer Company (FFC)",
    track: "pakistan_mto" as const,
    country: "Pakistan",
    sector: "Fertilizer & Chemicals",
    eligibility_notes:
      "BS Computer Science / Software Engineering graduates; strong preference for industrial familiarity and plant-floor discipline.",
    cgpa_requirement: 3.0,
    age_limit: 26,
    typical_hiring_months: "Sep – Nov",
    hiring_months: [9, 10, 11],
    test_pattern:
      "Analytical & quantitative reasoning, verbal comprehension, CS/IT core concepts, followed by technical + HR MTO panel interviews.",
    notes: "Primary target — leverage FFC chemical plant apprenticeship & DCS/SAP PM exposure.",
    careers_page_url: "https://www.ffc.com.pk/careers/",
    priority: 1,
  },
  {
    name: "Fatima Fertilizer",
    track: "pakistan_mto" as const,
    country: "Pakistan",
    sector: "Fertilizer & Energy",
    eligibility_notes:
      "Fresh CS/IT graduates with >= 3.0 CGPA, strong communication, and ERP/data analytics interest.",
    cgpa_requirement: 3.0,
    age_limit: 26,
    typical_hiring_months: "Aug – Oct",
    hiring_months: [8, 9, 10],
    test_pattern:
      "Online aptitude (numerical, logical, verbal), group assessment center, and panel interview.",
    notes: "Highlight fertilizer plant operations + SQL/Power BI reporting.",
    careers_page_url: "https://www.fatima-group.com/careers/",
    priority: 1,
  },
  {
    name: "HUBCO",
    track: "pakistan_mto" as const,
    country: "Pakistan",
    sector: "Power & Energy",
    eligibility_notes:
      "BS CS/IT/Engineering graduates with >= 3.0 CGPA; interest in enterprise IT infrastructure and power-sector reliability.",
    cgpa_requirement: 3.0,
    age_limit: 26,
    typical_hiring_months: "Jul – Oct",
    hiring_months: [7, 8, 9, 10],
    test_pattern:
      "SHL-style numerical & inductive reasoning, case study/group discussion, and final leadership panel.",
    notes: "Emphasize CCNA, ITIL Foundation, and OT security fundamentals.",
    careers_page_url: "https://www.hubpower.com/careers/",
    priority: 2,
  },
  {
    name: "PARCO",
    track: "pakistan_mto" as const,
    country: "Pakistan",
    sector: "Oil & Refining",
    eligibility_notes:
      "CS/IT graduates with >= 3.0 CGPA; strong safety-critical process awareness and database/networking fundamentals.",
    cgpa_requirement: 3.0,
    age_limit: 25,
    typical_hiring_months: "Oct – Dec",
    hiring_months: [10, 11, 12],
    test_pattern:
      "NTS/aptitude test (analytical, English, IT fundamentals) + technical & management interviews.",
    notes: "Highlight industrial telemetry FYP and safety-first plant culture.",
    careers_page_url: "https://www.parco.com.pk/careers/",
    priority: 2,
  },
];
