-- PathTracker Complete Database Schema, Constraints, Indexes, Triggers, and Row Level Security
-- Every user-owned table enforces user_id = auth.uid() across SELECT, INSERT, UPDATE, and DELETE.

-- ---------------------------------------------------------------------------
-- 1. PROFILES
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT 'Faraz'
    CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 120),
  university text NOT NULL DEFAULT ''
    CHECK (char_length(university) <= 160),
  degree_program text NOT NULL DEFAULT 'BS Computer Science'
    CHECK (char_length(btrim(degree_program)) BETWEEN 1 AND 120),
  graduation_date date NOT NULL DEFAULT DATE '2028-12-20',
  current_semester smallint NOT NULL DEFAULT 5
    CHECK (current_semester BETWEEN 1 AND 12),
  apprenticeship_company text NOT NULL DEFAULT 'Fauji Fertilizer Company (FFC)'
    CHECK (char_length(apprenticeship_company) <= 160),
  apprenticeship_unit text NOT NULL DEFAULT ''
    CHECK (char_length(apprenticeship_unit) <= 120),
  target_cgpa numeric(3, 2) NOT NULL DEFAULT 3.50
    CHECK (target_cgpa >= 0.00 AND target_cgpa <= 4.00),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Auto-provision profile row when a new auth user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  v_name := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(left(v_name, 120), 'PathTracker User'))
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. MILESTONES
-- ---------------------------------------------------------------------------
CREATE TABLE public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text NOT NULL DEFAULT ''
    CHECK (char_length(description) <= 2000),
  track text NOT NULL DEFAULT 'pakistan_mto'
    CHECK (track IN ('pakistan_mto', 'international_graduate', 'academics', 'apprenticeship')),
  category text NOT NULL DEFAULT 'mto_prep'
    CHECK (category IN ('academics', 'industrial_it', 'projects', 'mto_prep', 'international')),
  horizon text NOT NULL DEFAULT '2027-S1'
    CHECK (char_length(btrim(horizon)) BETWEEN 1 AND 40),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'in_progress', 'completed')),
  due_date date,
  sort_order integer NOT NULL DEFAULT 0
    CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_milestones_user_id_id UNIQUE (user_id, id)
);

CREATE INDEX idx_milestones_user_status ON public.milestones(user_id, status);
CREATE INDEX idx_milestones_user_due_date ON public.milestones(user_id, due_date);

CREATE TRIGGER trg_milestones_updated_at
  BEFORE UPDATE ON public.milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. TASKS
-- ---------------------------------------------------------------------------
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_id uuid,
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  track text NOT NULL DEFAULT 'mto_prep'
    CHECK (track IN ('ffc_plant', 'bs_cs', 'mto_prep', 'international')),
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'in_progress', 'done')),
  due_date date,
  is_today_focus boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_tasks_milestone_owner
    FOREIGN KEY (user_id, milestone_id)
    REFERENCES public.milestones(user_id, id)
    ON DELETE SET NULL
);

CREATE INDEX idx_tasks_user_status ON public.tasks(user_id, status);
CREATE INDEX idx_tasks_user_focus ON public.tasks(user_id, is_today_focus) WHERE is_today_focus = true;

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. COMPANIES
-- ---------------------------------------------------------------------------
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL
    CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  track text NOT NULL DEFAULT 'pakistan_mto'
    CHECK (track IN ('pakistan_mto', 'international_graduate')),
  country text NOT NULL DEFAULT 'Pakistan'
    CHECK (char_length(btrim(country)) BETWEEN 1 AND 80),
  sector text NOT NULL DEFAULT ''
    CHECK (char_length(sector) <= 120),
  eligibility_notes text NOT NULL DEFAULT ''
    CHECK (char_length(eligibility_notes) <= 4000),
  cgpa_requirement numeric(3, 2)
    CHECK (cgpa_requirement IS NULL OR (cgpa_requirement >= 0.00 AND cgpa_requirement <= 4.00)),
  age_limit smallint
    CHECK (age_limit IS NULL OR (age_limit BETWEEN 16 AND 65)),
  typical_hiring_months text NOT NULL DEFAULT ''
    CHECK (char_length(typical_hiring_months) <= 160),
  careers_page_url text
    CHECK (
      careers_page_url IS NULL
      OR (char_length(careers_page_url) <= 2048 AND careers_page_url ~* '^https?://')
    ),
  priority smallint NOT NULL DEFAULT 2
    CHECK (priority BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_companies_user_id_id UNIQUE (user_id, id)
);

CREATE INDEX idx_companies_user_track ON public.companies(user_id, track);

CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. JOB POSTINGS
-- ---------------------------------------------------------------------------
CREATE TABLE public.job_postings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid,
  company text NOT NULL
    CHECK (char_length(btrim(company)) BETWEEN 1 AND 160),
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  url text
    CHECK (url IS NULL OR (char_length(url) <= 2048 AND url ~* '^https?://')),
  location text NOT NULL DEFAULT ''
    CHECK (char_length(location) <= 160),
  country text NOT NULL DEFAULT 'Pakistan'
    CHECK (char_length(btrim(country)) BETWEEN 1 AND 80),
  category text NOT NULL DEFAULT 'pakistan_mto'
    CHECK (category IN ('pakistan_mto', 'international_graduate', 'internship', 'graduate_scheme')),
  deadline date,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('watching', 'open', 'applied', 'closed', 'archived')),
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_job_postings_user_id_id UNIQUE (user_id, id),
  CONSTRAINT fk_job_postings_company_owner
    FOREIGN KEY (user_id, company_id)
    REFERENCES public.companies(user_id, id)
    ON DELETE SET NULL
);

CREATE INDEX idx_job_postings_user_status ON public.job_postings(user_id, status);
CREATE INDEX idx_job_postings_user_deadline ON public.job_postings(user_id, deadline);

CREATE TRIGGER trg_job_postings_updated_at
  BEFORE UPDATE ON public.job_postings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. APPLICATIONS (Linked to job_postings via composite owner FK)
-- ---------------------------------------------------------------------------
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_posting_id uuid NOT NULL,
  stage text NOT NULL DEFAULT 'saved'
    CHECK (stage IN ('saved', 'applied', 'test', 'interview', 'offer', 'rejected')),
  applied_at date,
  next_step text NOT NULL DEFAULT ''
    CHECK (char_length(next_step) <= 300),
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_applications_user_id_id UNIQUE (user_id, id),
  CONSTRAINT fk_applications_job_posting_owner
    FOREIGN KEY (user_id, job_posting_id)
    REFERENCES public.job_postings(user_id, id)
    ON DELETE CASCADE
);

CREATE INDEX idx_applications_user_stage ON public.applications(user_id, stage);
CREATE INDEX idx_applications_job_posting ON public.applications(job_posting_id);

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. SKILLS
-- ---------------------------------------------------------------------------
CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL
    CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  category text NOT NULL DEFAULT 'cs_core'
    CHECK (category IN ('cs_core', 'enterprise_it', 'industrial_ot', 'mto_leadership', 'international_readiness')),
  target_level smallint NOT NULL DEFAULT 4
    CHECK (target_level BETWEEN 1 AND 5),
  progress smallint NOT NULL DEFAULT 0
    CHECK (progress BETWEEN 0 AND 100),
  evidence_url text
    CHECK (evidence_url IS NULL OR (char_length(evidence_url) <= 2048 AND evidence_url ~* '^https?://')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_skills_user_category ON public.skills(user_id, category);

CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. CERTIFICATIONS
-- ---------------------------------------------------------------------------
CREATE TABLE public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL
    CHECK (char_length(btrim(name)) BETWEEN 1 AND 180),
  provider text NOT NULL
    CHECK (char_length(btrim(provider)) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'in_progress', 'completed', 'expired')),
  target_date date,
  cost numeric(10, 2) NOT NULL DEFAULT 0.00
    CHECK (cost >= 0.00),
  currency text NOT NULL DEFAULT 'USD'
    CHECK (currency IN ('PKR', 'USD', 'AED', 'SAR', 'QAR', 'EUR', 'TRY', 'CNY')),
  credential_url text
    CHECK (credential_url IS NULL OR (char_length(credential_url) <= 2048 AND credential_url ~* '^https?://')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_certifications_user_status ON public.certifications(user_id, status);

CREATE TRIGGER trg_certifications_updated_at
  BEFORE UPDATE ON public.certifications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 9. DOCUMENTS (Metadata only)
-- ---------------------------------------------------------------------------
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 180),
  doc_type text NOT NULL DEFAULT 'cv'
    CHECK (doc_type IN ('cv', 'transcript', 'certificate', 'apprenticeship_letter', 'passport_visa', 'cover_letter', 'other')),
  file_name text NOT NULL
    CHECK (char_length(btrim(file_name)) BETWEEN 1 AND 255),
  mime_type text NOT NULL DEFAULT 'application/pdf'
    CHECK (char_length(btrim(mime_type)) BETWEEN 1 AND 120),
  size_bytes bigint NOT NULL DEFAULT 0
    CHECK (size_bytes >= 0 AND size_bytes <= 104857600),
  storage_path text NOT NULL DEFAULT ''
    CHECK (char_length(storage_path) <= 512),
  version_label text NOT NULL DEFAULT 'v1.0'
    CHECK (char_length(btrim(version_label)) BETWEEN 1 AND 40),
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_documents_user_type ON public.documents(user_id, doc_type);

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 10. CGPA SEMESTERS
-- ---------------------------------------------------------------------------
CREATE TABLE public.cgpa_semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester text NOT NULL
    CHECK (char_length(btrim(semester)) BETWEEN 1 AND 40),
  semester_number smallint
    CHECK (semester_number IS NULL OR (semester_number BETWEEN 1 AND 12)),
  gpa numeric(3, 2) NOT NULL
    CHECK (gpa >= 0.00 AND gpa <= 4.00),
  credit_hours numeric(4, 1) NOT NULL
    CHECK (credit_hours > 0.0 AND credit_hours <= 30.0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_cgpa_semesters_user_semester UNIQUE (user_id, semester)
);

CREATE INDEX idx_cgpa_semesters_user ON public.cgpa_semesters(user_id, semester_number);

CREATE TRIGGER trg_cgpa_semesters_updated_at
  BEFORE UPDATE ON public.cgpa_semesters
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 11. APPRENTICESHIP LOGS
-- ---------------------------------------------------------------------------
CREATE TABLE public.apprenticeship_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text NOT NULL
    CHECK (char_length(btrim(description)) BETWEEN 1 AND 4000),
  skills_used text[] NOT NULL DEFAULT '{}'
    CHECK (cardinality(skills_used) <= 20),
  impact text NOT NULL DEFAULT ''
    CHECK (char_length(impact) <= 2000),
  plant_unit text NOT NULL DEFAULT 'FFC'
    CHECK (char_length(btrim(plant_unit)) BETWEEN 1 AND 120),
  hours numeric(4, 1) NOT NULL DEFAULT 8.0
    CHECK (hours > 0.0 AND hours <= 24.0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_apprenticeship_logs_user_date ON public.apprenticeship_logs(user_id, date DESC);

CREATE TRIGGER trg_apprenticeship_logs_updated_at
  BEFORE UPDATE ON public.apprenticeship_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 12. PRACTICE LOGS
-- ---------------------------------------------------------------------------
CREATE TABLE public.practice_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL
    CHECK (type IN ('dsa_coding', 'mto_aptitude', 'sql_db', 'system_design', 'interview_mock', 'english_ielts', 'erp_sap')),
  minutes integer NOT NULL
    CHECK (minutes > 0 AND minutes <= 1440),
  score numeric(5, 2)
    CHECK (score IS NULL OR (score >= 0.00 AND score <= 100.00)),
  date date NOT NULL,
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_practice_logs_user_date ON public.practice_logs(user_id, date DESC);

CREATE TRIGGER trg_practice_logs_updated_at
  BEFORE UPDATE ON public.practice_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 13. REMINDERS
-- ---------------------------------------------------------------------------
CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  remind_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'dismissed', 'completed')),
  milestone_id uuid,
  application_id uuid,
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_reminders_milestone_owner
    FOREIGN KEY (user_id, milestone_id)
    REFERENCES public.milestones(user_id, id)
    ON DELETE SET NULL,
  CONSTRAINT fk_reminders_application_owner
    FOREIGN KEY (user_id, application_id)
    REFERENCES public.applications(user_id, id)
    ON DELETE SET NULL
);

CREATE INDEX idx_reminders_user_remind_at ON public.reminders(user_id, remind_at);

CREATE TRIGGER trg_reminders_updated_at
  BEFORE UPDATE ON public.reminders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY (STRICT SINGLE-OWNER ISOLATION ON EVERY TABLE)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'profiles',
    'milestones',
    'tasks',
    'companies',
    'job_postings',
    'applications',
    'skills',
    'certifications',
    'documents',
    'cgpa_semesters',
    'apprenticeship_logs',
    'practice_logs',
    'reminders'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM public;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated;', tbl);

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id);',
      tbl || '_select_own',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);',
      tbl || '_insert_own',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl || '_update_own',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id);',
      tbl || '_delete_own',
      tbl
    );
  END LOOP;
END
$$;
