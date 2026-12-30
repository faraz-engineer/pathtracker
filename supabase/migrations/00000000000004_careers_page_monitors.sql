-- Migration 00000000000004: Respectful Careers Page Monitor (change detection only)

CREATE TABLE IF NOT EXISTS public.careers_page_monitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL
    CHECK (char_length(btrim(company_name)) BETWEEN 1 AND 160),
  careers_url text NOT NULL
    CHECK (char_length(careers_url) BETWEEN 8 AND 2048 AND careers_url ~* '^https?://'),
  enabled boolean NOT NULL DEFAULT true,
  check_interval_hours integer NOT NULL DEFAULT 12
    CHECK (check_interval_hours IN (12, 24)),
  last_checked_at timestamptz,
  last_changed_at timestamptz,
  last_hash text
    CHECK (last_hash IS NULL OR char_length(last_hash) = 64),
  last_snapshot text NOT NULL DEFAULT ''
    CHECK (char_length(last_snapshot) <= 2000),
  last_status text NOT NULL DEFAULT 'never_checked'
    CHECK (
      last_status IN (
        'never_checked',
        'unchanged',
        'changed',
        'blocked_robots',
        'blocked_auth',
        'error'
      )
    ),
  last_http_status integer
    CHECK (last_http_status IS NULL OR (last_http_status >= 100 AND last_http_status <= 599)),
  last_error text NOT NULL DEFAULT ''
    CHECK (char_length(last_error) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_careers_monitors_user_url UNIQUE (user_id, careers_url)
);

CREATE INDEX IF NOT EXISTS idx_careers_monitors_user_due
  ON public.careers_page_monitors(user_id, enabled, last_checked_at);

DROP TRIGGER IF EXISTS trg_careers_page_monitors_updated_at ON public.careers_page_monitors;
CREATE TRIGGER trg_careers_page_monitors_updated_at
  BEFORE UPDATE ON public.careers_page_monitors
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE public.careers_page_monitors FROM anon;
REVOKE ALL ON TABLE public.careers_page_monitors FROM public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.careers_page_monitors TO authenticated;

ALTER TABLE public.careers_page_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.careers_page_monitors FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS careers_page_monitors_select_own ON public.careers_page_monitors;
CREATE POLICY careers_page_monitors_select_own
  ON public.careers_page_monitors FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS careers_page_monitors_insert_own ON public.careers_page_monitors;
CREATE POLICY careers_page_monitors_insert_own
  ON public.careers_page_monitors FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS careers_page_monitors_update_own ON public.careers_page_monitors;
CREATE POLICY careers_page_monitors_update_own
  ON public.careers_page_monitors FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS careers_page_monitors_delete_own ON public.careers_page_monitors;
CREATE POLICY careers_page_monitors_delete_own
  ON public.careers_page_monitors FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
