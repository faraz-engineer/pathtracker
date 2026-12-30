-- Migration 00000000000002: Extend job_postings, applications, reminders, and profiles
-- for Jobs & Applications tracking, stage timelines, and 7d/3d/1d deadline reminders.

-- ---------------------------------------------------------------------------
-- 1. PROFILES: Telegram notification preferences (chat ID only; bot token stays in server env)
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS telegram_chat_id text
    CHECK (telegram_chat_id IS NULL OR char_length(btrim(telegram_chat_id)) BETWEEN 1 AND 64),
  ADD COLUMN IF NOT EXISTS telegram_enabled boolean NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------------
-- 2. JOB POSTINGS: Expand category options to MTO, Graduate Trainee, IT Officer, Other
-- ---------------------------------------------------------------------------
ALTER TABLE public.job_postings
  DROP CONSTRAINT IF EXISTS job_postings_category_check;

ALTER TABLE public.job_postings
  ADD CONSTRAINT job_postings_category_check
  CHECK (
    category IN (
      'mto',
      'graduate_trainee',
      'it_officer',
      'other',
      'pakistan_mto',
      'international_graduate',
      'internship',
      'graduate_scheme'
    )
  );

-- ---------------------------------------------------------------------------
-- 3. APPLICATIONS: Detail drawer fields, stage timeline, and Kanban sort order
-- ---------------------------------------------------------------------------
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS interview_date date,
  ADD COLUMN IF NOT EXISTS test_date date,
  ADD COLUMN IF NOT EXISTS contact_person text NOT NULL DEFAULT ''
    CHECK (char_length(contact_person) <= 160),
  ADD COLUMN IF NOT EXISTS documents_used text[] NOT NULL DEFAULT '{}'
    CHECK (cardinality(documents_used) <= 20),
  ADD COLUMN IF NOT EXISTS stage_history jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(stage_history) = 'array'),
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0
    CHECK (sort_order >= 0);

CREATE INDEX IF NOT EXISTS idx_applications_user_stage_order
  ON public.applications(user_id, stage, sort_order);

-- ---------------------------------------------------------------------------
-- 4. REMINDERS: Link to job_postings + 7d/3d/1d offset + delivery tracking
-- ---------------------------------------------------------------------------
ALTER TABLE public.reminders
  ADD COLUMN IF NOT EXISTS job_posting_id uuid,
  ADD COLUMN IF NOT EXISTS days_before smallint
    CHECK (days_before IS NULL OR days_before IN (1, 3, 7)),
  ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'both'
    CHECK (channel IN ('in_app', 'telegram', 'both')),
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_reminders_job_posting_owner'
  ) THEN
    ALTER TABLE public.reminders
      ADD CONSTRAINT fk_reminders_job_posting_owner
      FOREIGN KEY (user_id, job_posting_id)
      REFERENCES public.job_postings(user_id, id)
      ON DELETE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_reminders_user_status_remind_at
  ON public.reminders(user_id, status, remind_at);

CREATE UNIQUE INDEX IF NOT EXISTS uq_reminders_job_days_before
  ON public.reminders(user_id, job_posting_id, days_before)
  WHERE job_posting_id IS NOT NULL AND days_before IS NOT NULL;
