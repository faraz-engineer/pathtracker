import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PATHTRACKER_TABLES } from "@/types";

const MIGRATION_PATH = path.resolve(
  __dirname,
  "../../supabase/migrations/00000000000001_pathtracker_schema.sql"
);

const sql = fs.readFileSync(MIGRATION_PATH, "utf8");

describe("Supabase SQL Schema & RLS Policy Audit", () => {
  it("defines every required PathTracker table with user_id NOT NULL and timestamps", () => {
    for (const table of PATHTRACKER_TABLES) {
      const tableRegex = new RegExp(`CREATE TABLE public\\.${table}\\s*\\(([\\s\\S]*?)\\);`, "m");
      const match = sql.match(tableRegex);
      expect(match, `Missing CREATE TABLE for ${table}`).not.toBeNull();

      const body = match?.[1] ?? "";
      expect(body).toContain("user_id uuid NOT NULL");
      expect(body).toContain("REFERENCES auth.users(id) ON DELETE CASCADE");
      expect(body).toContain("created_at timestamptz NOT NULL DEFAULT now()");
      expect(body).toContain("updated_at timestamptz NOT NULL DEFAULT now()");
      expect(body).toContain("CHECK (");
    }
  });

  it("attaches an updated_at BEFORE UPDATE trigger to every table", () => {
    for (const table of PATHTRACKER_TABLES) {
      const triggerPattern = new RegExp(
        `CREATE TRIGGER trg_${table}_updated_at\\s+BEFORE UPDATE ON public\\.${table}\\s+FOR EACH ROW\\s+EXECUTE FUNCTION public\\.set_updated_at\\(\\);`,
        "m"
      );
      expect(sql).toMatch(triggerPattern);
    }
  });

  it("enables and forces Row Level Security with auth.uid() = user_id policies on every table", () => {
    for (const table of PATHTRACKER_TABLES) {
      expect(sql).toContain(`'${table}'`);
    }

    expect(sql).toContain("REVOKE ALL ON TABLE public.%I FROM anon;");
    expect(sql).toContain("REVOKE ALL ON TABLE public.%I FROM public;");
    expect(sql).toContain(
      "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated;"
    );
    expect(sql).toContain("ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;");
    expect(sql).toContain("ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;");
    expect(sql).toContain("FOR SELECT TO authenticated USING (auth.uid() = user_id)");
    expect(sql).toContain("FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)");
    expect(sql).toContain(
      "FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)"
    );
    expect(sql).toContain("FOR DELETE TO authenticated USING (auth.uid() = user_id)");
  });

  it("enforces composite ownership foreign keys on linked child tables", () => {
    expect(sql).toContain("FOREIGN KEY (user_id, milestone_id)");
    expect(sql).toContain("FOREIGN KEY (user_id, company_id)");
    expect(sql).toContain("FOREIGN KEY (user_id, job_posting_id)");
    expect(sql).toContain("FOREIGN KEY (user_id, application_id)");
  });
});
