// Generates supabase/migrations/0001_initial_schema.sql from the entity schemas
// in supabase/schema-source/*.json (the original data model). Run: node scripts/generate-schema.mjs
// Kept in-repo to document exactly how the SQL schema was derived from the model.
import fs from 'node:fs'
import path from 'node:path'

const ENTITY_DIR = 'supabase/schema-source'
const OUT = 'supabase/migrations/0001_initial_schema.sql'

// Entity name -> table name (must match src/api/client.js TABLES).
const TABLES = {
  Child: 'children',
  Medication: 'medications',
  MedicationAdministration: 'medication_administrations',
  HealthAppointment: 'health_appointments',
  CourtDate: 'court_dates',
  ContactVisit: 'contact_visits',
  CaseworkerNote: 'caseworker_notes',
  CareTeamContact: 'care_team_contacts',
  DailyCareLog: 'daily_care_logs',
  Incident: 'incidents',
  LifeStoryChapter: 'life_story_chapters',
  MemoryBoxItem: 'memory_box_items',
  ThingsAboutMe: 'things_about_me',
  HouseholdMember: 'household_members',
  SupportRequest: 'support_requests',
  CarerWellbeing: 'carer_wellbeing',
  AppFeedback: 'app_feedback',
  AccountDeletionRequest: 'account_deletion_requests',
}

function sqlType(prop) {
  if (prop.format === 'date') return 'date'
  if (prop.format === 'date-time') return 'timestamptz'
  switch (prop.type) {
    case 'number': return 'numeric'
    case 'integer': return 'integer'
    case 'boolean': return 'boolean'
    case 'array':
    case 'object': return 'jsonb'
    default: return 'text'
  }
}

function literalDefault(prop) {
  if (prop.default === undefined) return ''
  if (typeof prop.default === 'boolean') return ` default ${prop.default}`
  if (typeof prop.default === 'number') return ` default ${prop.default}`
  return ` default '${String(prop.default).replace(/'/g, "''")}'`
}

let sql = `-- KinCare initial schema (generated from supabase/schema-source/*.json)
-- Idempotent / re-runnable. Owner-based Row Level Security on every table.
set check_function_bodies = off;

-- updated_date trigger ------------------------------------------------------
create or replace function public.set_updated_date()
returns trigger language plpgsql as $$
begin
  new.updated_date = now();
  return new;
end; $$;

-- profiles: app-specific fields for each auth user --------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user',
  onboarding_complete boolean not null default false,
  plan text not null default 'free',
  stripe_customer_id text,
  subscription_status text,
  terms_accepted_at timestamptz,
  terms_version text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_date();

-- Auto-create a profile row when a new auth user signs up ------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

`

for (const [entity, table] of Object.entries(TABLES)) {
  const schema = JSON.parse(fs.readFileSync(path.join(ENTITY_DIR, `${entity}.json`), 'utf8'))
  const props = schema.properties || {}
  const cols = Object.entries(props).map(([name, prop]) => {
    return `  ${name} ${sqlType(prop)}${literalDefault(prop)}`
  })
  sql += `-- ${entity} -> ${table}\n`
  sql += `create table if not exists public.${table} (\n`
  sql += `  id uuid primary key default gen_random_uuid(),\n`
  sql += `  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n`
  sql += cols.join(',\n')
  sql += `,\n  created_date timestamptz not null default now(),\n`
  sql += `  updated_date timestamptz not null default now()\n);\n`
  sql += `create index if not exists idx_${table}_user on public.${table}(user_id);\n`
  if (props.child_id) {
    sql += `create index if not exists idx_${table}_child on public.${table}(child_id);\n`
  }
  sql += `alter table public.${table} enable row level security;\n`
  // One owner policy per command keeps it least-privilege and explicit.
  for (const [cmd, clause] of [
    ['select', 'using (user_id = auth.uid())'],
    ['insert', 'with check (user_id = auth.uid())'],
    ['update', 'using (user_id = auth.uid()) with check (user_id = auth.uid())'],
    ['delete', 'using (user_id = auth.uid())'],
  ]) {
    sql += `drop policy if exists "${table}_${cmd}_own" on public.${table};\n`
    sql += `create policy "${table}_${cmd}_own" on public.${table} for ${cmd} ${clause};\n`
  }
  sql += `drop trigger if exists trg_${table}_updated on public.${table};\n`
  sql += `create trigger trg_${table}_updated before update on public.${table} for each row execute function public.set_updated_date();\n\n`
}

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, sql)
console.log(`Wrote ${OUT} (${Object.keys(TABLES).length} tables + profiles)`)
