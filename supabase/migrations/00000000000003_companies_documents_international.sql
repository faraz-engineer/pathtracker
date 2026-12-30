-- Migration 00000000000003: Companies hiring calendar & test pattern,
-- Documents private Supabase Storage bucket + signed URL support,
-- and International country readiness checklists (UAE, Qatar, Saudi Arabia, Turkey, China).

-- ---------------------------------------------------------------------------
-- 1. COMPANIES: Test pattern, personal notes, and hiring months (1..12)
-- ---------------------------------------------------------------------------
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS test_pattern text NOT NULL DEFAULT ''
    CHECK (char_length(test_pattern) <= 2000),
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 4000),
  ADD COLUMN IF NOT EXISTS hiring_months smallint[] NOT NULL DEFAULT '{}'
    CHECK (cardinality(hiring_months) <= 12);

-- ---------------------------------------------------------------------------
-- 2. DOCUMENTS: External URL + Private Storage Bucket & Per-User Policies
-- ---------------------------------------------------------------------------
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS external_url text
    CHECK (
      external_url IS NULL
      OR (char_length(external_url) <= 2048 AND external_url ~* '^https?://')
    );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pathtracker-documents',
  'pathtracker-documents',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760;

DROP POLICY IF EXISTS "pathtracker_docs_select_own" ON storage.objects;
CREATE POLICY "pathtracker_docs_select_own"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'pathtracker-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "pathtracker_docs_insert_own" ON storage.objects;
CREATE POLICY "pathtracker_docs_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'pathtracker-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "pathtracker_docs_update_own" ON storage.objects;
CREATE POLICY "pathtracker_docs_update_own"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'pathtracker-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'pathtracker-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "pathtracker_docs_delete_own" ON storage.objects;
CREATE POLICY "pathtracker_docs_delete_own"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'pathtracker-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 3. INTERNATIONAL READINESS (UAE, Qatar, Saudi Arabia, Turkey, China)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.international_readiness (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  country text NOT NULL
    CHECK (country IN ('UAE', 'Qatar', 'Saudi Arabia', 'Turkey', 'China')),
  visa_notes text NOT NULL DEFAULT ''
    CHECK (char_length(visa_notes) <= 2000),
  language_to_learn text NOT NULL DEFAULT ''
    CHECK (char_length(language_to_learn) <= 200),
  relevant_certifications text[] NOT NULL DEFAULT '{}'
    CHECK (cardinality(relevant_certifications) <= 20),
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(checklist) = 'array'),
  notes text NOT NULL DEFAULT ''
    CHECK (char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_international_user_country UNIQUE (user_id, country)
);

CREATE INDEX IF NOT EXISTS idx_international_readiness_user
  ON public.international_readiness(user_id, country);

DROP TRIGGER IF EXISTS trg_international_readiness_updated_at ON public.international_readiness;
CREATE TRIGGER trg_international_readiness_updated_at
  BEFORE UPDATE ON public.international_readiness
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE public.international_readiness FROM anon;
REVOKE ALL ON TABLE public.international_readiness FROM public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.international_readiness TO authenticated;

ALTER TABLE public.international_readiness ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.international_readiness FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS international_readiness_select_own ON public.international_readiness;
CREATE POLICY international_readiness_select_own
  ON public.international_readiness FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS international_readiness_insert_own ON public.international_readiness;
CREATE POLICY international_readiness_insert_own
  ON public.international_readiness FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS international_readiness_update_own ON public.international_readiness;
CREATE POLICY international_readiness_update_own
  ON public.international_readiness FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS international_readiness_delete_own ON public.international_readiness;
CREATE POLICY international_readiness_delete_own
  ON public.international_readiness FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
