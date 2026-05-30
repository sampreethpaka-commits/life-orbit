import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// This endpoint creates missing tables using a Postgres-level admin operation.
// It uses the raw SQL execution via Supabase's rpc infrastructure.
// IMPORTANT: Delete this route after running once.

export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get('secret');
  if (secret !== 'lifeorbit-migrate-2026') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
  }

  // Use the anon key — table creation requires service role.
  // We'll use the Supabase Management REST API to run SQL.
  // Extract project ref from URL: https://<ref>.supabase.co
  const projectRef = supabaseUrl.replace('https://', '').replace('.supabase.co', '');

  const results: Record<string, any> = {};

  const sqlStatements = [
    {
      name: 'create_orbit_memory',
      sql: `
        CREATE TABLE IF NOT EXISTS public.orbit_memory (
          id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          mood          NUMERIC(4,1) NOT NULL DEFAULT 5,
          stress_level  NUMERIC(4,1) NOT NULL DEFAULT 5,
          energy_level  NUMERIC(4,1) NOT NULL DEFAULT 5,
          sleep_hours   NUMERIC(4,1) NOT NULL DEFAULT 7,
          work_hours    NUMERIC(4,1) NOT NULL DEFAULT 8,
          social_hours  NUMERIC(4,1) NOT NULL DEFAULT 2,
          emotional_summary TEXT,
          orbit_state_json  JSONB DEFAULT '{}',
          created_at    TIMESTAMPTZ DEFAULT NOW()
        );
      `
    },
    {
      name: 'orbit_memory_indexes',
      sql: `
        CREATE INDEX IF NOT EXISTS orbit_memory_user_id_idx ON public.orbit_memory(user_id);
        CREATE INDEX IF NOT EXISTS orbit_memory_created_at_idx ON public.orbit_memory(user_id, created_at DESC);
      `
    },
    {
      name: 'orbit_memory_rls_enable',
      sql: `ALTER TABLE public.orbit_memory ENABLE ROW LEVEL SECURITY;`
    },
    {
      name: 'orbit_memory_rls_select',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "orbit_memory_select_own" ON public.orbit_memory FOR SELECT USING (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'orbit_memory_rls_insert',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "orbit_memory_insert_own" ON public.orbit_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'orbit_memory_rls_update',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "orbit_memory_update_own" ON public.orbit_memory FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'orbit_memory_rls_delete',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "orbit_memory_delete_own" ON public.orbit_memory FOR DELETE USING (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'create_reflection_sessions',
      sql: `
        CREATE TABLE IF NOT EXISTS public.reflection_sessions (
          id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          conversation_history  JSONB DEFAULT '[]',
          ai_context_snapshot   JSONB DEFAULT '{}',
          emotional_tags        TEXT[] DEFAULT '{}',
          created_at            TIMESTAMPTZ DEFAULT NOW(),
          updated_at            TIMESTAMPTZ DEFAULT NOW()
        );
      `
    },
    {
      name: 'reflection_sessions_indexes',
      sql: `
        CREATE INDEX IF NOT EXISTS reflection_sessions_user_id_idx ON public.reflection_sessions(user_id);
        CREATE INDEX IF NOT EXISTS reflection_sessions_updated_at_idx ON public.reflection_sessions(user_id, updated_at DESC);
      `
    },
    {
      name: 'reflection_sessions_rls_enable',
      sql: `ALTER TABLE public.reflection_sessions ENABLE ROW LEVEL SECURITY;`
    },
    {
      name: 'reflection_sessions_rls_select',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "reflection_sessions_select_own" ON public.reflection_sessions FOR SELECT USING (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'reflection_sessions_rls_insert',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "reflection_sessions_insert_own" ON public.reflection_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'reflection_sessions_rls_update',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "reflection_sessions_update_own" ON public.reflection_sessions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
    {
      name: 'reflection_sessions_rls_delete',
      sql: `
        DO $$ BEGIN
          CREATE POLICY "reflection_sessions_delete_own" ON public.reflection_sessions FOR DELETE USING (auth.uid() = user_id);
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      `
    },
  ];

  // Try using Supabase's pg_execute RPC (available via service role)
  // We only have anon key, so we try the exec_sql RPC if it exists on the project
  for (const stmt of sqlStatements) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sql: stmt.sql }),
      });

      if (res.ok) {
        results[stmt.name] = '✅ success';
      } else {
        const err = await res.json().catch(() => ({}));
        results[stmt.name] = `⚠️ ${err.message || err.error || JSON.stringify(err)}`;
      }
    } catch (e: any) {
      results[stmt.name] = `❌ ${e.message}`;
    }
  }

  return NextResponse.json({
    message: 'Migration attempted. Check results.',
    results,
    note: 'If exec_sql RPC failed, use the Supabase SQL Editor manually.',
    sqlEditorUrl: `https://supabase.com/dashboard/project/${projectRef}/sql/new`,
  });
}
