-- Sign-in logs table: records every sign-in attempt
CREATE TABLE IF NOT EXISTS public.sign_in_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email       TEXT NOT NULL,
  signed_in_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address  TEXT,
  user_agent  TEXT
);

GRANT SELECT, INSERT ON public.sign_in_logs TO authenticated;
GRANT ALL ON public.sign_in_logs TO service_role;

ALTER TABLE public.sign_in_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert their own log rows
DROP POLICY IF EXISTS "Users insert own sign_in_logs" ON public.sign_in_logs;
CREATE POLICY "Users insert own sign_in_logs"
  ON public.sign_in_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to view all logs (for admin visibility)
DROP POLICY IF EXISTS "Authenticated users view sign_in_logs" ON public.sign_in_logs;
CREATE POLICY "Authenticated users view sign_in_logs"
  ON public.sign_in_logs FOR SELECT
  USING (auth.role() = 'authenticated');
