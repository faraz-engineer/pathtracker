-- PathTracker Core Extensions & Trigger Functions
-- Executed first to provide UUID helpers and immutable updated_at timestamp triggers.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Automatically sets updated_at = now() on every row update.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
