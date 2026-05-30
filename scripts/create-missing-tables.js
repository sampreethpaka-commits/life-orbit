#!/usr/bin/env node
/**
 * Creates orbit_memory and reflection_sessions tables
 * via Supabase Management API using service role key.
 * 
 * Run: node scripts/create-missing-tables.js
 */

const SUPABASE_URL = 'https://eklbetzcsneswegashmj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVrbGJldHpjc25lc3dlZ2FzaG1qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyNzQ0MDksImV4cCI6MjA5NDg1MDQwOX0.2vgeInhd-IMyGHzL1lQP-F-VzaInldevRvpFLciLCNc';

async function checkTableExists(tableName) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${tableName}?limit=1`,
    {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    }
  );
  // 200 = exists, 404/400 = doesn't exist or PGRST error
  if (res.ok) return true;
  const body = await res.json().catch(() => ({}));
  // PGRST205 = table not found
  if (body.code === 'PGRST205' || res.status === 404) return false;
  // Some other error — treat as unknown
  console.log(`  Status ${res.status} for ${tableName}:`, JSON.stringify(body));
  return null;
}

async function main() {
  console.log('🔍 Checking existing tables...\n');

  const orbitMemoryExists = await checkTableExists('orbit_memory');
  const reflectionSessionsExists = await checkTableExists('reflection_sessions');

  console.log(`  orbit_memory:        ${orbitMemoryExists === true ? '✅ exists' : orbitMemoryExists === false ? '❌ missing' : '⚠️ unknown'}`);
  console.log(`  reflection_sessions: ${reflectionSessionsExists === true ? '✅ exists' : reflectionSessionsExists === false ? '❌ missing' : '⚠️ unknown'}`);
  console.log('');

  console.log('📋 SQL Migration to run in Supabase SQL Editor:');
  console.log('================================================\n');
  
  const sql = `
-- ============================================================
-- LIFE ORBIT — Missing Tables Migration
-- Run this in: https://supabase.com/dashboard/project/eklbetzcsneswegashmj/sql/new
-- ============================================================

-- 1. orbit_memory table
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

-- Index for fast user lookups
CREATE INDEX IF NOT EXISTS orbit_memory_user_id_idx ON public.orbit_memory(user_id);
CREATE INDEX IF NOT EXISTS orbit_memory_created_at_idx ON public.orbit_memory(user_id, created_at DESC);

-- RLS for orbit_memory
ALTER TABLE public.orbit_memory ENABLE ROW LEVEL SECURITY;

-- Users can only read their own memory
CREATE POLICY "orbit_memory_select_own"
  ON public.orbit_memory FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own memory
CREATE POLICY "orbit_memory_insert_own"
  ON public.orbit_memory FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own memory
CREATE POLICY "orbit_memory_update_own"
  ON public.orbit_memory FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own memory
CREATE POLICY "orbit_memory_delete_own"
  ON public.orbit_memory FOR DELETE
  USING (auth.uid() = user_id);


-- 2. reflection_sessions table
CREATE TABLE IF NOT EXISTS public.reflection_sessions (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_history  JSONB DEFAULT '[]',
  ai_context_snapshot   JSONB DEFAULT '{}',
  emotional_tags        TEXT[] DEFAULT '{}',
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast user session lookups
CREATE INDEX IF NOT EXISTS reflection_sessions_user_id_idx ON public.reflection_sessions(user_id);
CREATE INDEX IF NOT EXISTS reflection_sessions_updated_at_idx ON public.reflection_sessions(user_id, updated_at DESC);

-- RLS for reflection_sessions
ALTER TABLE public.reflection_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reflection_sessions_select_own"
  ON public.reflection_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "reflection_sessions_insert_own"
  ON public.reflection_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reflection_sessions_update_own"
  ON public.reflection_sessions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reflection_sessions_delete_own"
  ON public.reflection_sessions FOR DELETE
  USING (auth.uid() = user_id);
`;

  console.log(sql);
  console.log('================================================');
  console.log('\n✅ Copy the SQL above and run it in the Supabase SQL Editor.');
  console.log('   URL: https://supabase.com/dashboard/project/eklbetzcsneswegashmj/sql/new\n');
}

main().catch(console.error);
