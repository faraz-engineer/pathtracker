import type {
  MilestoneCategory,
  MilestoneStatus,
  MilestoneTrack,
  RoadmapPhase,
  TaskPriority,
  TaskStatus,
  TaskTrack,
} from "@/features/roadmap/types";

export interface SeedTaskInput {
  title: string;
  track: TaskTrack;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  is_today_focus: boolean;
}

export interface SeedMilestoneInput {
  title: string;
  description: string;
  track: MilestoneTrack;
  category: MilestoneCategory;
  horizon: RoadmapPhase;
  status: MilestoneStatus;
  due_date: string | null;
  sort_order: number;
  tasks: SeedTaskInput[];
}

/**
 * Tailored 2026–2028 roadmap seed for a BS CS student & FFC plant apprentice
 * targeting Pakistan Industrial IT MTO and international graduate roles.
 * Intentionally excludes internships in favor of the FFC Apprenticeship achievements log.
 */
export const INITIAL_ROADMAP_SEED: readonly SeedMilestoneInput[] = [
  // Phase 1: Foundation
  {
    title: "Keep CGPA above 3.0",
    description:
      "Maintain a cumulative GPA >= 3.0 (target 3.4+) across all BS Computer Science semesters to clear MTO and international graduate cutoffs.",
    track: "academics",
    category: "academics",
    horizon: "Foundation",
    status: "in_progress",
    due_date: "2028-12-15",
    sort_order: 10,
    tasks: [
      {
        title: "Audit current semester credit hours and target grades",
        track: "bs_cs",
        priority: "high",
        status: "done",
        due_date: "2026-12-30",
        is_today_focus: false,
      },
      {
        title: "Block 10 hrs/week for core CS courses & lab assignments",
        track: "bs_cs",
        priority: "high",
        status: "in_progress",
        due_date: "2027-01-15",
        is_today_focus: true,
      },
    ],
  },
  {
    title: "Shadow IT & instrumentation teams at FFC",
    description:
      "Build cross-functional relationships with FFC plant IT, network, and instrumentation engineers to understand how OT telemetry meets enterprise IT.",
    track: "apprenticeship",
    category: "industrial_it",
    horizon: "Foundation",
    status: "in_progress",
    due_date: "2027-04-30",
    sort_order: 20,
    tasks: [
      {
        title: "Shadow FFC instrumentation shift lead during DCS check",
        track: "ffc_plant",
        priority: "high",
        status: "todo",
        due_date: "2027-01-25",
        is_today_focus: true,
      },
    ],
  },
  {
    title: "Earn CCNA certification",
    description:
      "Master enterprise routing, switching, VLANs, subnetting, and industrial network segmentation for OT/IT roles.",
    track: "pakistan_mto",
    category: "industrial_it",
    horizon: "Foundation",
    status: "planned",
    due_date: "2027-06-15",
    sort_order: 30,
    tasks: [
      {
        title: "Complete CCNA OSI, IPv4 subnetting, and VLAN labs",
        track: "mto_prep",
        priority: "medium",
        status: "todo",
        due_date: "2027-02-28",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Earn ITIL Foundation",
    description:
      "Learn IT service management (incident, problem, change, and asset lifecycles) used by enterprise IT teams at FFC, HUBCO, and PARCO.",
    track: "pakistan_mto",
    category: "mto_prep",
    horizon: "Foundation",
    status: "planned",
    due_date: "2027-06-30",
    sort_order: 40,
    tasks: [
      {
        title: "Review ITIL 4 service value system and practice exam",
        track: "mto_prep",
        priority: "low",
        status: "todo",
        due_date: "2027-05-15",
        is_today_focus: false,
      },
    ],
  },

  // Phase 2: Skill Building
  {
    title: "Build SQL and Power BI skills",
    description:
      "Write analytical SQL queries (CTEs, window functions) and build operational KPI dashboards in Power BI.",
    track: "pakistan_mto",
    category: "industrial_it",
    horizon: "Skill Building",
    status: "planned",
    due_date: "2027-09-15",
    sort_order: 50,
    tasks: [
      {
        title: "Build a sample plant downtime & maintenance Power BI dashboard",
        track: "mto_prep",
        priority: "medium",
        status: "todo",
        due_date: "2027-08-20",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Learn SAP basics (ERP & SAP PM)",
    description:
      "Understand core SAP ERP navigation, Plant Maintenance (PM) work orders, and Material Management (MM) flows observed in fertilizer plants.",
    track: "pakistan_mto",
    category: "industrial_it",
    horizon: "Skill Building",
    status: "planned",
    due_date: "2027-10-30",
    sort_order: 60,
    tasks: [
      {
        title: "Document FFC maintenance notification to SAP PM order flow",
        track: "ffc_plant",
        priority: "medium",
        status: "todo",
        due_date: "2027-10-05",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Industrial control systems (DCS/SCADA) & OT security basics",
    description:
      "Study Purdue Model architecture, PLC/DCS/SCADA fundamentals, and IEC 62443 OT cybersecurity principles.",
    track: "apprenticeship",
    category: "industrial_it",
    horizon: "Skill Building",
    status: "planned",
    due_date: "2027-11-30",
    sort_order: 70,
    tasks: [
      {
        title: "Map Purdue Model zones against FFC plant network",
        track: "ffc_plant",
        priority: "medium",
        status: "todo",
        due_date: "2027-11-10",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Apprenticeship achievements log",
    description:
      "Curate verified FFC plant shift accomplishments, process optimizations, and STAR-formatted stories from the chemical plant floor.",
    track: "apprenticeship",
    category: "mto_prep",
    horizon: "Skill Building",
    status: "in_progress",
    due_date: "2027-12-20",
    sort_order: 80,
    tasks: [
      {
        title: "Write 5 STAR stories from FFC plant apprenticeship shifts",
        track: "ffc_plant",
        priority: "high",
        status: "todo",
        due_date: "2027-12-01",
        is_today_focus: true,
      },
    ],
  },

  // Phase 3: Final Year
  {
    title: "Build a Plant+IT Final Year Project (FYP)",
    description:
      "Architect and deliver a capstone connecting industrial telemetry/predictive maintenance or ERP workflow automation with modern software engineering.",
    track: "academics",
    category: "projects",
    horizon: "Final Year",
    status: "planned",
    due_date: "2028-06-30",
    sort_order: 90,
    tasks: [
      {
        title: "Draft Plant+IT FYP proposal and architecture diagram",
        track: "bs_cs",
        priority: "high",
        status: "todo",
        due_date: "2028-01-20",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Develop leadership evidence",
    description:
      "Lead FYP team sprints, mentor junior apprentices/classmates, or coordinate a campus/plant technical initiative for MTO assessment centers.",
    track: "pakistan_mto",
    category: "mto_prep",
    horizon: "Final Year",
    status: "planned",
    due_date: "2028-07-15",
    sort_order: 100,
    tasks: [
      {
        title: "Log 3 measurable team leadership examples with outcomes",
        track: "mto_prep",
        priority: "medium",
        status: "todo",
        due_date: "2028-05-30",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Start aptitude, English & IQ test preparation (2028)",
    description:
      "Practice numerical reasoning, verbal comprehension, SHL/NTS-style analytical tests, and IELTS/English readiness for MTO & GCC intakes.",
    track: "pakistan_mto",
    category: "mto_prep",
    horizon: "Final Year",
    status: "planned",
    due_date: "2028-08-31",
    sort_order: 110,
    tasks: [
      {
        title: "Complete 2 timed numerical & logical reasoning mocks",
        track: "mto_prep",
        priority: "medium",
        status: "todo",
        due_date: "2028-03-15",
        is_today_focus: false,
      },
    ],
  },

  // Phase 4: Application Season
  {
    title: "Prepare CV and LinkedIn",
    description:
      "Tailor a crisp 1-page ATS CV highlighting BS CS, FFC chemical plant apprenticeship, CCNA/ITIL, and Plant+IT FYP.",
    track: "pakistan_mto",
    category: "mto_prep",
    horizon: "Application Season",
    status: "planned",
    due_date: "2028-09-20",
    sort_order: 120,
    tasks: [
      {
        title: "Finalize IT MTO CV v1 & update LinkedIn headline/projects",
        track: "mto_prep",
        priority: "high",
        status: "todo",
        due_date: "2028-09-10",
        is_today_focus: false,
      },
    ],
  },
  {
    title: "Apply to MTO programs & international graduate roles",
    description:
      "Submit targeted applications to FFC, Fatima Fertilizer, HUBCO, PARCO IT MTO programs and graduate IT roles in UAE, Qatar, Saudi Arabia, Turkey, and China.",
    track: "pakistan_mto",
    category: "international",
    horizon: "Application Season",
    status: "planned",
    due_date: "2028-12-15",
    sort_order: 130,
    tasks: [
      {
        title: "Submit FFC, Fatima, HUBCO, and PARCO MTO applications",
        track: "mto_prep",
        priority: "high",
        status: "todo",
        due_date: "2028-11-15",
        is_today_focus: false,
      },
      {
        title: "Submit GCC, Turkey & China graduate IT applications",
        track: "international",
        priority: "medium",
        status: "todo",
        due_date: "2028-12-01",
        is_today_focus: false,
      },
    ],
  },

  // Phase 5: Post-Graduation
  {
    title: "Transition into Industrial IT MTO / Graduate Role",
    description:
      "Complete final BS CS clearance, transition out of FFC apprenticeship, and onboard into your selected IT MTO or international graduate cohort.",
    track: "international_graduate",
    category: "international",
    horizon: "Post-Graduation",
    status: "planned",
    due_date: "2029-02-01",
    sort_order: 140,
    tasks: [
      {
        title: "Compile degree transcript, clearance & experience letters",
        track: "bs_cs",
        priority: "medium",
        status: "todo",
        due_date: "2029-01-15",
        is_today_focus: false,
      },
    ],
  },
];
