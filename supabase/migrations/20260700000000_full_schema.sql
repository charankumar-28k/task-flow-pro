-- ============================================================
-- TaskFlow — Full Schema Reset
-- Run this in: Supabase Dashboard → SQL Editor → Run
-- ============================================================

-- ── 0. Drop existing objects safely ─────────────────────────
DO $$ BEGIN
  -- drop triggers only if their tables exist
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='profiles')    THEN DROP TRIGGER IF EXISTS set_updated_at_profiles    ON public.profiles;    END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='tasks')       THEN DROP TRIGGER IF EXISTS set_updated_at_tasks       ON public.tasks;       END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='settings')    THEN DROP TRIGGER IF EXISTS set_updated_at_settings    ON public.settings;    END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='streaks')     THEN DROP TRIGGER IF EXISTS set_updated_at_streaks     ON public.streaks;     END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='portfolio')   THEN DROP TRIGGER IF EXISTS set_updated_at_portfolio   ON public.portfolio;   END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='friends')     THEN DROP TRIGGER IF EXISTS set_updated_at_friends     ON public.friends;     END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='teams')       THEN DROP TRIGGER IF EXISTS set_updated_at_teams       ON public.teams;       END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='daily_repeat')THEN DROP TRIGGER IF EXISTS set_updated_at_daily_repeat ON public.daily_repeat; END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='notifications')THEN DROP TRIGGER IF EXISTS set_updated_at_notifications ON public.notifications; END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='profiles')    THEN DROP TRIGGER IF EXISTS on_auth_user_created        ON public.profiles;    END IF;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

DROP TABLE IF EXISTS public.activity        CASCADE;
DROP TABLE IF EXISTS public.quiz_history    CASCADE;
DROP TABLE IF EXISTS public.notifications   CASCADE;
DROP TABLE IF EXISTS public.daily_repeat    CASCADE;
DROP TABLE IF EXISTS public.teams           CASCADE;
DROP TABLE IF EXISTS public.friends         CASCADE;
DROP TABLE IF EXISTS public.portfolio       CASCADE;
DROP TABLE IF EXISTS public.streaks         CASCADE;
DROP TABLE IF EXISTS public.settings        CASCADE;
DROP TABLE IF EXISTS public.tasks           CASCADE;
DROP TABLE IF EXISTS public.profiles        CASCADE;

DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user()   CASCADE;

-- ── 1. Shared trigger function ───────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

-- ── 2. profiles ──────────────────────────────────────────────
-- id = auth.uid() — no separate auto-generated id
CREATE TABLE public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_profiles
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles: own row" ON public.profiles
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ── 3. tasks ─────────────────────────────────────────────────
-- id = gen_random_uuid() (Supabase UUID shown in UI)
CREATE TABLE public.tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  category    text NOT NULL DEFAULT 'Work',
  priority    text NOT NULL DEFAULT 'Medium',
  status      text NOT NULL DEFAULT 'Pending',
  due_date    date,
  is_daily    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_tasks_user_id  ON public.tasks(user_id);
CREATE INDEX idx_tasks_due_date ON public.tasks(due_date);
CREATE INDEX idx_tasks_status   ON public.tasks(status);

CREATE TRIGGER set_updated_at_tasks
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tasks: own rows" ON public.tasks
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 4. settings ──────────────────────────────────────────────
-- user_id = auth.uid() — one row per user
CREATE TABLE public.settings (
  user_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme          text NOT NULL DEFAULT 'light',
  display_name   text,
  email_notif    boolean NOT NULL DEFAULT true,
  daily_reminder boolean NOT NULL DEFAULT true,
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_settings
  BEFORE UPDATE ON public.settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings: own row" ON public.settings
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 5. streaks ───────────────────────────────────────────────
-- user_id = auth.uid() — one row per user, days[] stores ISO date strings
CREATE TABLE public.streaks (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  days       text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_streaks
  BEFORE UPDATE ON public.streaks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "streaks: own row" ON public.streaks
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 6. portfolio ─────────────────────────────────────────────
-- user_id = auth.uid() — one row per user
CREATE TABLE public.portfolio (
  user_id      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name         text,
  title        text,
  bio          text,
  location     text,
  website      text,
  github       text,
  linkedin     text,
  skills       jsonb NOT NULL DEFAULT '[]',
  experience   jsonb NOT NULL DEFAULT '[]',
  projects     jsonb NOT NULL DEFAULT '[]',
  achievements jsonb NOT NULL DEFAULT '[]',
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_portfolio
  BEFORE UPDATE ON public.portfolio
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.portfolio ENABLE ROW LEVEL SECURITY;
CREATE POLICY "portfolio: own row" ON public.portfolio
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 7. friends ───────────────────────────────────────────────
-- user_id = auth.uid() — entire list stored as JSONB in one row
CREATE TABLE public.friends (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  list       jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_friends
  BEFORE UPDATE ON public.friends
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
CREATE POLICY "friends: own row" ON public.friends
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 8. teams ─────────────────────────────────────────────────
-- user_id = auth.uid() — entire list stored as JSONB in one row
CREATE TABLE public.teams (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  list       jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_teams
  BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teams: own row" ON public.teams
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 9. daily_repeat ──────────────────────────────────────────
CREATE TABLE public.daily_repeat (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  templates  jsonb NOT NULL DEFAULT '[]',
  last_run   timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER set_updated_at_daily_repeat
  BEFORE UPDATE ON public.daily_repeat
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.daily_repeat ENABLE ROW LEVEL SECURITY;
CREATE POLICY "daily_repeat: own row" ON public.daily_repeat
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 10. notifications ────────────────────────────────────────
-- id = gen_random_uuid() (Supabase UUID shown in UI)
CREATE TABLE public.notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title      text NOT NULL,
  body       text NOT NULL DEFAULT '',
  kind       text NOT NULL DEFAULT 'notification',
  read       boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);

CREATE TRIGGER set_updated_at_notifications
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications: own rows" ON public.notifications
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 11. quiz_history ─────────────────────────────────────────
-- id = gen_random_uuid() (Supabase UUID shown in UI)
-- one row per quiz attempt — no updates allowed
CREATE TABLE public.quiz_history (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category   text NOT NULL,
  topic      text,
  score      integer NOT NULL DEFAULT 0,
  total      integer NOT NULL DEFAULT 10,
  date       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_quiz_history_user_id ON public.quiz_history(user_id);
CREATE INDEX idx_quiz_history_date    ON public.quiz_history(date DESC);

ALTER TABLE public.quiz_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quiz_history: own rows" ON public.quiz_history
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 12. activity ─────────────────────────────────────────────
-- id = gen_random_uuid() (Supabase UUID shown in UI)
-- append-only log — no updates
CREATE TABLE public.activity (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind    text NOT NULL,
  detail  jsonb NOT NULL DEFAULT '{}',
  ts      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_user_id ON public.activity(user_id);
CREATE INDEX idx_activity_ts      ON public.activity(ts DESC);

ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity: own rows" ON public.activity
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 13. Auto-create profile on sign-up ───────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 14. sign_in_logs ────────────────────────────────────────
-- Stores every login: user_id, email, timestamp, ip, user-agent
CREATE TABLE public.sign_in_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email        text NOT NULL,
  signed_in_at timestamptz NOT NULL DEFAULT now(),
  ip_address   text,
  user_agent   text
);
CREATE INDEX idx_sign_in_logs_user_id ON public.sign_in_logs(user_id);
CREATE INDEX idx_sign_in_logs_at      ON public.sign_in_logs(signed_in_at DESC);

ALTER TABLE public.sign_in_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sign_in_logs: own rows" ON public.sign_in_logs
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 15. Enable Realtime for tasks ────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
