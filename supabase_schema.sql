-- Supabase Database Schema Migration for Life Orbit Platform (Phase 8 Production Edition)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  timezone text,
  onboarding_completed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Policies for Profiles
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);


-- 2. Onboarding Table
create table if not exists public.onboarding (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  goals jsonb,
  priorities jsonb,
  sleep_target numeric(4,2),
  work_target numeric(4,2),
  wellness_preferences jsonb
);

alter table public.onboarding enable row level security;

create policy "Users can perform actions on their own onboarding details" on public.onboarding
  for all using (auth.uid() = user_id);


-- 3. Checkins Table
create table if not exists public.checkins (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  mood int check (mood >= 1 and mood <= 10) not null,
  energy int check (energy >= 1 and energy <= 10) not null,
  stress int check (stress >= 1 and stress <= 10) not null,
  sleep_hours numeric(4,2) not null,
  exercise int not null, -- exercise in minutes
  social int check (social >= 1 and social <= 10) not null,
  work_hours numeric(4,2) default 0.0,
  family_time numeric(4,2) default 0.0,
  friends_time numeric(4,2) default 0.0,
  hobby_time numeric(4,2) default 0.0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.checkins enable row level security;

create policy "Users can perform actions on their own checkins" on public.checkins
  for all using (auth.uid() = user_id);


-- 4. Orbit Metrics Table
create table if not exists public.orbit_metrics (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  work_score numeric(5,2) not null,
  family_score numeric(5,2) not null,
  sleep_score numeric(5,2) not null,
  mental_score numeric(5,2) not null,
  exercise_score numeric(5,2) not null,
  social_score numeric(5,2) not null,
  balance_score numeric(5,2) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orbit_metrics enable row level security;

create policy "Users can perform actions on their own orbit metrics" on public.orbit_metrics
  for all using (auth.uid() = user_id);


-- 5. Insights Table
create table if not exists public.insights (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null, -- 'warning' | 'recommendation' | 'celebration'
  message text not null,
  severity text not null, -- 'low' | 'medium' | 'high'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.insights enable row level security;

create policy "Users can perform actions on their own insights" on public.insights
  for all using (auth.uid() = user_id);


-- 6. Notifications Table
create table if not exists public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  message text not null,
  read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notifications enable row level security;

create policy "Users can perform actions on their own notifications" on public.notifications
  for all using (auth.uid() = user_id);


-- Trigger to automatically create profile on auth.users signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, timezone)
  values (
    new.id, 
    new.email, 
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Explorer'), 
    coalesce(new.raw_user_meta_data->>'timezone', 'UTC')
  );

  insert into public.user_preferences (user_id, theme, accent_color, primary_color)
  values (new.id, 'dark', '#00ff88', '#0a0e27')
  on conflict (user_id) do nothing;

  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. AI Insights Table
create table if not exists public.ai_insights (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  summary text not null,
  recommendations jsonb not null,
  behavioral_trends text,
  balance_analysis text,
  emotional_state text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.ai_insights enable row level security;
create policy "Users can view their own ai insights" on public.ai_insights for select using (auth.uid() = user_id);
create policy "Users can insert their own ai insights" on public.ai_insights for insert with check (auth.uid() = user_id);

-- 8. Journal Entries Table
create table if not exists public.journal_entries (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  checkin_id uuid references public.checkins(id) on delete cascade,
  content text not null,
  mood int check (mood >= 1 and mood <= 10),
  ai_insights text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.journal_entries enable row level security;
create policy "Users can view their own journal entries" on public.journal_entries for select using (auth.uid() = user_id);
create policy "Users can insert their own journal entries" on public.journal_entries for insert with check (auth.uid() = user_id);

-- 9. User Preferences Table
create table if not exists public.user_preferences (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  theme text default 'dark' not null,
  accent_color text default '#00ff88' not null,
  primary_color text default '#0a0e27' not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_preferences enable row level security;

create policy "Users can perform actions on their own preferences" on public.user_preferences
  for all using (auth.uid() = user_id);

-- Ensure onboarding_completed exists on profiles
alter table public.profiles add column if not exists onboarding_completed boolean default false;


-- 10. Reflection Sessions Table
create table if not exists public.reflection_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  conversation_history jsonb not null default '[]'::jsonb,
  ai_context_snapshot jsonb not null default '{}'::jsonb,
  emotional_tags text[] not null default '{}'::text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.reflection_sessions enable row level security;

create policy "Users can perform all actions on their own reflection sessions" on public.reflection_sessions
  for all using (auth.uid() = user_id);


-- 11. Orbit Memory Table
create table if not exists public.orbit_memory (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  mood int not null,
  stress_level int not null,
  energy_level int not null,
  sleep_hours numeric(4,2) not null,
  work_hours numeric(4,2) default 0.0,
  social_hours numeric(4,2) default 0.0,
  emotional_summary text,
  orbit_state_json jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orbit_memory enable row level security;

create policy "Users can perform all actions on their own memory snapshots" on public.orbit_memory
  for all using (auth.uid() = user_id);




