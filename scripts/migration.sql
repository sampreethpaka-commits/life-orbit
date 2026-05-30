CREATE TABLE IF NOT EXISTS public.orbit_memory (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood              NUMERIC(4,1) NOT NULL DEFAULT 5,
  stress_level      NUMERIC(4,1) NOT NULL DEFAULT 5,
  energy_level      NUMERIC(4,1) NOT NULL DEFAULT 5,
  sleep_hours       NUMERIC(4,1) NOT NULL DEFAULT 7,
  work_hours        NUMERIC(4,1) NOT NULL DEFAULT 8,
  social_hours      NUMERIC(4,1) NOT NULL DEFAULT 2,
  emotional_summary TEXT,
  orbit_state_json  JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS orbit_memory_user_id_idx
  ON public.orbit_memory(user_id);

CREATE INDEX IF NOT EXISTS orbit_memory_created_at_idx
  ON public.orbit_memory(user_id, created_at DESC);

ALTER TABLE public.orbit_memory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orbit_memory_select_own" ON public.orbit_memory;
CREATE POLICY "orbit_memory_select_own"
  ON public.orbit_memory FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "orbit_memory_insert_own" ON public.orbit_memory;
CREATE POLICY "orbit_memory_insert_own"
  ON public.orbit_memory FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "orbit_memory_update_own" ON public.orbit_memory;
CREATE POLICY "orbit_memory_update_own"
  ON public.orbit_memory FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "orbit_memory_delete_own" ON public.orbit_memory;
CREATE POLICY "orbit_memory_delete_own"
  ON public.orbit_memory FOR DELETE
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.reflection_sessions (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_history  JSONB DEFAULT '[]',
  ai_context_snapshot   JSONB DEFAULT '{}',
  emotional_tags        TEXT[] DEFAULT '{}',
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS reflection_sessions_user_id_idx
  ON public.reflection_sessions(user_id);

CREATE INDEX IF NOT EXISTS reflection_sessions_updated_at_idx
  ON public.reflection_sessions(user_id, updated_at DESC);

ALTER TABLE public.reflection_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reflection_sessions_select_own" ON public.reflection_sessions;
CREATE POLICY "reflection_sessions_select_own"
  ON public.reflection_sessions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "reflection_sessions_insert_own" ON public.reflection_sessions;
CREATE POLICY "reflection_sessions_insert_own"
  ON public.reflection_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reflection_sessions_update_own" ON public.reflection_sessions;
CREATE POLICY "reflection_sessions_update_own"
  ON public.reflection_sessions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reflection_sessions_delete_own" ON public.reflection_sessions;
CREATE POLICY "reflection_sessions_delete_own"
  ON public.reflection_sessions FOR DELETE
  USING (auth.uid() = user_id);

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('orbit_memory', 'reflection_sessions')
ORDER BY table_name;
