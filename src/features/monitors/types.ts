export type MonitorStatus =
  "never_checked" | "unchanged" | "changed" | "blocked_robots" | "blocked_auth" | "error";

export interface CareersMonitorItem {
  id: string;
  user_id: string;
  company_name: string;
  careers_url: string;
  enabled: boolean;
  check_interval_hours: 12 | 24;
  last_checked_at: string | null;
  last_changed_at: string | null;
  last_hash: string | null;
  last_snapshot: string;
  last_status: MonitorStatus;
  last_http_status: number | null;
  last_error: string;
  created_at: string;
  updated_at: string;
}
