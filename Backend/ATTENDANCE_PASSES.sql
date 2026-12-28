-- Apply once after SUPABASE_SETUP.sql and provisioning the restricted API login.
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS walk_in boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS public.attendance_passes (
  digest text PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.attendance_sessions(session_id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  redeemed_by uuid REFERENCES public.users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS attendance_pass_expiry ON public.attendance_passes(expires_at);
ALTER TABLE public.attendance_passes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.attendance_passes FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.attendance_passes TO oscode_api;
DROP POLICY IF EXISTS oscode_backend_access ON public.attendance_passes;
CREATE POLICY oscode_backend_access ON public.attendance_passes FOR ALL TO oscode_api USING (true) WITH CHECK (true);
