export const ROADMAP_PHASES = [
  "Foundation",
  "Skill Building",
  "Final Year",
  "Application Season",
  "Post-Graduation",
] as const;

export type RoadmapPhase = (typeof ROADMAP_PHASES)[number];

export type MilestoneStatus = "planned" | "in_progress" | "completed";
export type MilestoneTrack =
  "pakistan_mto" | "international_graduate" | "academics" | "apprenticeship";
export type MilestoneCategory =
  "academics" | "industrial_it" | "projects" | "mto_prep" | "international";

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskTrack = "ffc_plant" | "bs_cs" | "mto_prep" | "international";

export interface RoadmapTask {
  id: string;
  user_id: string;
  milestone_id: string | null;
  title: string;
  track: TaskTrack;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  is_today_focus: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RoadmapMilestone {
  id: string;
  user_id: string;
  title: string;
  description: string;
  track: MilestoneTrack;
  category: MilestoneCategory;
  horizon: RoadmapPhase;
  status: MilestoneStatus;
  due_date: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  tasks: RoadmapTask[];
}

export const PHASE_META: Record<
  RoadmapPhase,
  { window: string; subtitle: string; badgeTone: "accent" | "info" | "warning" | "neutral" }
> = {
  Foundation: {
    window: "Dec 2026 – Jun 2027",
    subtitle: "Academic baseline, FFC plant shadowing, and core networking & ITIL foundations.",
    badgeTone: "accent",
  },
  "Skill Building": {
    window: "Jul 2027 – Dec 2027",
    subtitle:
      "SQL/Power BI, SAP ERP fundamentals, DCS/SCADA & OT security, and apprenticeship log.",
    badgeTone: "info",
  },
  "Final Year": {
    window: "Jan 2028 – Aug 2028",
    subtitle:
      "Plant+IT Final Year Project, leadership evidence, and 2028 aptitude/IQ/English prep.",
    badgeTone: "warning",
  },
  "Application Season": {
    window: "Sep 2028 – Dec 2028",
    subtitle:
      "CV/LinkedIn polish, Pakistan IT MTO intakes (FFC, Fatima, HUBCO, PARCO), and GCC/Intl.",
    badgeTone: "accent",
  },
  "Post-Graduation": {
    window: "Jan 2029+",
    subtitle: "Onboarding into Industrial IT MTO or international graduate rotation.",
    badgeTone: "neutral",
  },
};

export const MILESTONE_STATUS_LABEL: Record<MilestoneStatus, string> = {
  planned: "Not Started",
  in_progress: "In Progress",
  completed: "Done",
};

export const MILESTONE_TRACK_LABEL: Record<MilestoneTrack, string> = {
  pakistan_mto: "Pakistan MTO",
  international_graduate: "International Grad",
  academics: "BS CS Academics",
  apprenticeship: "FFC Apprenticeship",
};
