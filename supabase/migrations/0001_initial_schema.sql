-- KinCare initial schema (generated from supabase/schema-source/*.json)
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

-- Child -> children
create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  first_name text,
  preferred_name text,
  last_name text,
  dob date,
  place_of_birth text,
  cultural_background text,
  faith_tradition text,
  languages text,
  photo_url text,
  placement_start_date date,
  placement_type text,
  status text,
  blood_type text,
  allergies text,
  chronic_conditions text,
  disability_needs text,
  medicare_number text,
  gp_name text,
  gp_clinic text,
  gp_phone text,
  school_name text,
  school_year text,
  school_teacher text,
  caseworker_name text,
  caseworker_phone text,
  agency_name text,
  agency_after_hours text,
  physical_description text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_children_user on public.children(user_id);
alter table public.children enable row level security;
drop policy if exists "children_select_own" on public.children;
create policy "children_select_own" on public.children for select using (user_id = auth.uid());
drop policy if exists "children_insert_own" on public.children;
create policy "children_insert_own" on public.children for insert with check (user_id = auth.uid());
drop policy if exists "children_update_own" on public.children;
create policy "children_update_own" on public.children for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "children_delete_own" on public.children;
create policy "children_delete_own" on public.children for delete using (user_id = auth.uid());
drop trigger if exists trg_children_updated on public.children;
create trigger trg_children_updated before update on public.children for each row execute function public.set_updated_date();

-- Medication -> medications
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  name text,
  dose text,
  frequency text,
  times text,
  route text,
  prescribing_doctor text,
  start_date date,
  stock_count numeric,
  special_instructions text,
  is_active boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_medications_user on public.medications(user_id);
create index if not exists idx_medications_child on public.medications(child_id);
alter table public.medications enable row level security;
drop policy if exists "medications_select_own" on public.medications;
create policy "medications_select_own" on public.medications for select using (user_id = auth.uid());
drop policy if exists "medications_insert_own" on public.medications;
create policy "medications_insert_own" on public.medications for insert with check (user_id = auth.uid());
drop policy if exists "medications_update_own" on public.medications;
create policy "medications_update_own" on public.medications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "medications_delete_own" on public.medications;
create policy "medications_delete_own" on public.medications for delete using (user_id = auth.uid());
drop trigger if exists trg_medications_updated on public.medications;
create trigger trg_medications_updated before update on public.medications for each row execute function public.set_updated_date();

-- MedicationAdministration -> medication_administrations
create table if not exists public.medication_administrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  medication_id text,
  child_id text,
  administered_at text,
  was_refused boolean,
  notes text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_medication_administrations_user on public.medication_administrations(user_id);
create index if not exists idx_medication_administrations_child on public.medication_administrations(child_id);
alter table public.medication_administrations enable row level security;
drop policy if exists "medication_administrations_select_own" on public.medication_administrations;
create policy "medication_administrations_select_own" on public.medication_administrations for select using (user_id = auth.uid());
drop policy if exists "medication_administrations_insert_own" on public.medication_administrations;
create policy "medication_administrations_insert_own" on public.medication_administrations for insert with check (user_id = auth.uid());
drop policy if exists "medication_administrations_update_own" on public.medication_administrations;
create policy "medication_administrations_update_own" on public.medication_administrations for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "medication_administrations_delete_own" on public.medication_administrations;
create policy "medication_administrations_delete_own" on public.medication_administrations for delete using (user_id = auth.uid());
drop trigger if exists trg_medication_administrations_updated on public.medication_administrations;
create trigger trg_medication_administrations_updated before update on public.medication_administrations for each row execute function public.set_updated_date();

-- HealthAppointment -> health_appointments
create table if not exists public.health_appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  provider_name text,
  specialty text,
  appointment_date date,
  appointment_time text,
  location text,
  transport_arranged boolean,
  purpose text,
  outcome_notes text,
  referrals text,
  follow_up_required boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_health_appointments_user on public.health_appointments(user_id);
create index if not exists idx_health_appointments_child on public.health_appointments(child_id);
alter table public.health_appointments enable row level security;
drop policy if exists "health_appointments_select_own" on public.health_appointments;
create policy "health_appointments_select_own" on public.health_appointments for select using (user_id = auth.uid());
drop policy if exists "health_appointments_insert_own" on public.health_appointments;
create policy "health_appointments_insert_own" on public.health_appointments for insert with check (user_id = auth.uid());
drop policy if exists "health_appointments_update_own" on public.health_appointments;
create policy "health_appointments_update_own" on public.health_appointments for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "health_appointments_delete_own" on public.health_appointments;
create policy "health_appointments_delete_own" on public.health_appointments for delete using (user_id = auth.uid());
drop trigger if exists trg_health_appointments_updated on public.health_appointments;
create trigger trg_health_appointments_updated before update on public.health_appointments for each row execute function public.set_updated_date();

-- CourtDate -> court_dates
create table if not exists public.court_dates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  court_name text,
  hearing_date date,
  hearing_time text,
  location text,
  matter_type text,
  current_orders_summary text,
  what_being_sought text,
  legal_representatives text,
  outcome_notes text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_court_dates_user on public.court_dates(user_id);
create index if not exists idx_court_dates_child on public.court_dates(child_id);
alter table public.court_dates enable row level security;
drop policy if exists "court_dates_select_own" on public.court_dates;
create policy "court_dates_select_own" on public.court_dates for select using (user_id = auth.uid());
drop policy if exists "court_dates_insert_own" on public.court_dates;
create policy "court_dates_insert_own" on public.court_dates for insert with check (user_id = auth.uid());
drop policy if exists "court_dates_update_own" on public.court_dates;
create policy "court_dates_update_own" on public.court_dates for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "court_dates_delete_own" on public.court_dates;
create policy "court_dates_delete_own" on public.court_dates for delete using (user_id = auth.uid());
drop trigger if exists trg_court_dates_updated on public.court_dates;
create trigger trg_court_dates_updated before update on public.court_dates for each row execute function public.set_updated_date();

-- ContactVisit -> contact_visits
create table if not exists public.contact_visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  visit_date date,
  visit_time text,
  location text,
  attendees text,
  supervisor_name text,
  duration_minutes numeric,
  child_before text,
  child_during text,
  child_after text,
  concerns text,
  notes text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_contact_visits_user on public.contact_visits(user_id);
create index if not exists idx_contact_visits_child on public.contact_visits(child_id);
alter table public.contact_visits enable row level security;
drop policy if exists "contact_visits_select_own" on public.contact_visits;
create policy "contact_visits_select_own" on public.contact_visits for select using (user_id = auth.uid());
drop policy if exists "contact_visits_insert_own" on public.contact_visits;
create policy "contact_visits_insert_own" on public.contact_visits for insert with check (user_id = auth.uid());
drop policy if exists "contact_visits_update_own" on public.contact_visits;
create policy "contact_visits_update_own" on public.contact_visits for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "contact_visits_delete_own" on public.contact_visits;
create policy "contact_visits_delete_own" on public.contact_visits for delete using (user_id = auth.uid());
drop trigger if exists trg_contact_visits_updated on public.contact_visits;
create trigger trg_contact_visits_updated before update on public.contact_visits for each row execute function public.set_updated_date();

-- CaseworkerNote -> caseworker_notes
create table if not exists public.caseworker_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  communication_date date,
  initiated_by text,
  discussion_summary text,
  actions_agreed text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_caseworker_notes_user on public.caseworker_notes(user_id);
create index if not exists idx_caseworker_notes_child on public.caseworker_notes(child_id);
alter table public.caseworker_notes enable row level security;
drop policy if exists "caseworker_notes_select_own" on public.caseworker_notes;
create policy "caseworker_notes_select_own" on public.caseworker_notes for select using (user_id = auth.uid());
drop policy if exists "caseworker_notes_insert_own" on public.caseworker_notes;
create policy "caseworker_notes_insert_own" on public.caseworker_notes for insert with check (user_id = auth.uid());
drop policy if exists "caseworker_notes_update_own" on public.caseworker_notes;
create policy "caseworker_notes_update_own" on public.caseworker_notes for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "caseworker_notes_delete_own" on public.caseworker_notes;
create policy "caseworker_notes_delete_own" on public.caseworker_notes for delete using (user_id = auth.uid());
drop trigger if exists trg_caseworker_notes_updated on public.caseworker_notes;
create trigger trg_caseworker_notes_updated before update on public.caseworker_notes for each row execute function public.set_updated_date();

-- CareTeamContact -> care_team_contacts
create table if not exists public.care_team_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  name text,
  role text,
  organisation text,
  phone text,
  email text,
  notes text,
  is_emergency_contact boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_care_team_contacts_user on public.care_team_contacts(user_id);
create index if not exists idx_care_team_contacts_child on public.care_team_contacts(child_id);
alter table public.care_team_contacts enable row level security;
drop policy if exists "care_team_contacts_select_own" on public.care_team_contacts;
create policy "care_team_contacts_select_own" on public.care_team_contacts for select using (user_id = auth.uid());
drop policy if exists "care_team_contacts_insert_own" on public.care_team_contacts;
create policy "care_team_contacts_insert_own" on public.care_team_contacts for insert with check (user_id = auth.uid());
drop policy if exists "care_team_contacts_update_own" on public.care_team_contacts;
create policy "care_team_contacts_update_own" on public.care_team_contacts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "care_team_contacts_delete_own" on public.care_team_contacts;
create policy "care_team_contacts_delete_own" on public.care_team_contacts for delete using (user_id = auth.uid());
drop trigger if exists trg_care_team_contacts_updated on public.care_team_contacts;
create trigger trg_care_team_contacts_updated before update on public.care_team_contacts for each row execute function public.set_updated_date();

-- DailyCareLog -> daily_care_logs
create table if not exists public.daily_care_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  log_date date,
  overall_status text,
  sleep_quality text,
  sleep_hours numeric,
  eating_status text,
  school_attended boolean,
  school_absence_reason text,
  mood_description text,
  notable_events text,
  concerns text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_daily_care_logs_user on public.daily_care_logs(user_id);
create index if not exists idx_daily_care_logs_child on public.daily_care_logs(child_id);
alter table public.daily_care_logs enable row level security;
drop policy if exists "daily_care_logs_select_own" on public.daily_care_logs;
create policy "daily_care_logs_select_own" on public.daily_care_logs for select using (user_id = auth.uid());
drop policy if exists "daily_care_logs_insert_own" on public.daily_care_logs;
create policy "daily_care_logs_insert_own" on public.daily_care_logs for insert with check (user_id = auth.uid());
drop policy if exists "daily_care_logs_update_own" on public.daily_care_logs;
create policy "daily_care_logs_update_own" on public.daily_care_logs for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "daily_care_logs_delete_own" on public.daily_care_logs;
create policy "daily_care_logs_delete_own" on public.daily_care_logs for delete using (user_id = auth.uid());
drop trigger if exists trg_daily_care_logs_updated on public.daily_care_logs;
create trigger trg_daily_care_logs_updated before update on public.daily_care_logs for each row execute function public.set_updated_date();

-- Incident -> incidents
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  incident_type text,
  occurred_at text,
  description text,
  who_was_present text,
  response_taken text,
  who_was_notified text,
  statutory_report_required boolean,
  statutory_report_lodged_at text,
  severity text,
  is_locked boolean,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_incidents_user on public.incidents(user_id);
create index if not exists idx_incidents_child on public.incidents(child_id);
alter table public.incidents enable row level security;
drop policy if exists "incidents_select_own" on public.incidents;
create policy "incidents_select_own" on public.incidents for select using (user_id = auth.uid());
drop policy if exists "incidents_insert_own" on public.incidents;
create policy "incidents_insert_own" on public.incidents for insert with check (user_id = auth.uid());
drop policy if exists "incidents_update_own" on public.incidents;
create policy "incidents_update_own" on public.incidents for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "incidents_delete_own" on public.incidents;
create policy "incidents_delete_own" on public.incidents for delete using (user_id = auth.uid());
drop trigger if exists trg_incidents_updated on public.incidents;
create trigger trg_incidents_updated before update on public.incidents for each row execute function public.set_updated_date();

-- LifeStoryChapter -> life_story_chapters
create table if not exists public.life_story_chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  chapter_type text,
  title text,
  content text,
  date_range text,
  photos text,
  sort_order numeric,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_life_story_chapters_user on public.life_story_chapters(user_id);
create index if not exists idx_life_story_chapters_child on public.life_story_chapters(child_id);
alter table public.life_story_chapters enable row level security;
drop policy if exists "life_story_chapters_select_own" on public.life_story_chapters;
create policy "life_story_chapters_select_own" on public.life_story_chapters for select using (user_id = auth.uid());
drop policy if exists "life_story_chapters_insert_own" on public.life_story_chapters;
create policy "life_story_chapters_insert_own" on public.life_story_chapters for insert with check (user_id = auth.uid());
drop policy if exists "life_story_chapters_update_own" on public.life_story_chapters;
create policy "life_story_chapters_update_own" on public.life_story_chapters for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "life_story_chapters_delete_own" on public.life_story_chapters;
create policy "life_story_chapters_delete_own" on public.life_story_chapters for delete using (user_id = auth.uid());
drop trigger if exists trg_life_story_chapters_updated on public.life_story_chapters;
create trigger trg_life_story_chapters_updated before update on public.life_story_chapters for each row execute function public.set_updated_date();

-- MemoryBoxItem -> memory_box_items
create table if not exists public.memory_box_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  item_type text,
  file_url text,
  date_of_item date,
  caption text,
  who_was_there text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_memory_box_items_user on public.memory_box_items(user_id);
create index if not exists idx_memory_box_items_child on public.memory_box_items(child_id);
alter table public.memory_box_items enable row level security;
drop policy if exists "memory_box_items_select_own" on public.memory_box_items;
create policy "memory_box_items_select_own" on public.memory_box_items for select using (user_id = auth.uid());
drop policy if exists "memory_box_items_insert_own" on public.memory_box_items;
create policy "memory_box_items_insert_own" on public.memory_box_items for insert with check (user_id = auth.uid());
drop policy if exists "memory_box_items_update_own" on public.memory_box_items;
create policy "memory_box_items_update_own" on public.memory_box_items for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "memory_box_items_delete_own" on public.memory_box_items;
create policy "memory_box_items_delete_own" on public.memory_box_items for delete using (user_id = auth.uid());
drop trigger if exists trg_memory_box_items_updated on public.memory_box_items;
create trigger trg_memory_box_items_updated before update on public.memory_box_items for each row execute function public.set_updated_date();

-- ThingsAboutMe -> things_about_me
create table if not exists public.things_about_me (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_id text,
  loves text,
  finds_hard text,
  what_helps_when_upset text,
  proud_of text,
  favourite_foods text,
  food_allergies text,
  bedtime_routine text,
  morning_routine text,
  comfort_items text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_things_about_me_user on public.things_about_me(user_id);
create index if not exists idx_things_about_me_child on public.things_about_me(child_id);
alter table public.things_about_me enable row level security;
drop policy if exists "things_about_me_select_own" on public.things_about_me;
create policy "things_about_me_select_own" on public.things_about_me for select using (user_id = auth.uid());
drop policy if exists "things_about_me_insert_own" on public.things_about_me;
create policy "things_about_me_insert_own" on public.things_about_me for insert with check (user_id = auth.uid());
drop policy if exists "things_about_me_update_own" on public.things_about_me;
create policy "things_about_me_update_own" on public.things_about_me for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "things_about_me_delete_own" on public.things_about_me;
create policy "things_about_me_delete_own" on public.things_about_me for delete using (user_id = auth.uid());
drop trigger if exists trg_things_about_me_updated on public.things_about_me;
create trigger trg_things_about_me_updated before update on public.things_about_me for each row execute function public.set_updated_date();

-- HouseholdMember -> household_members
create table if not exists public.household_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text,
  dob date,
  relationship text,
  wwc_number text,
  wwc_expiry_date date,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_household_members_user on public.household_members(user_id);
alter table public.household_members enable row level security;
drop policy if exists "household_members_select_own" on public.household_members;
create policy "household_members_select_own" on public.household_members for select using (user_id = auth.uid());
drop policy if exists "household_members_insert_own" on public.household_members;
create policy "household_members_insert_own" on public.household_members for insert with check (user_id = auth.uid());
drop policy if exists "household_members_update_own" on public.household_members;
create policy "household_members_update_own" on public.household_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "household_members_delete_own" on public.household_members;
create policy "household_members_delete_own" on public.household_members for delete using (user_id = auth.uid());
drop trigger if exists trg_household_members_updated on public.household_members;
create trigger trg_household_members_updated before update on public.household_members for each row execute function public.set_updated_date();

-- SupportRequest -> support_requests
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text,
  email text,
  message text,
  app_version text,
  submitted_at text,
  status text default 'new',
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_support_requests_user on public.support_requests(user_id);
alter table public.support_requests enable row level security;
drop policy if exists "support_requests_select_own" on public.support_requests;
create policy "support_requests_select_own" on public.support_requests for select using (user_id = auth.uid());
drop policy if exists "support_requests_insert_own" on public.support_requests;
create policy "support_requests_insert_own" on public.support_requests for insert with check (user_id = auth.uid());
drop policy if exists "support_requests_update_own" on public.support_requests;
create policy "support_requests_update_own" on public.support_requests for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "support_requests_delete_own" on public.support_requests;
create policy "support_requests_delete_own" on public.support_requests for delete using (user_id = auth.uid());
drop trigger if exists trg_support_requests_updated on public.support_requests;
create trigger trg_support_requests_updated before update on public.support_requests for each row execute function public.set_updated_date();

-- CarerWellbeing -> carer_wellbeing
create table if not exists public.carer_wellbeing (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_commencing date,
  overall_score numeric,
  support_adequate boolean,
  placement_sustainable boolean,
  what_is_needed text,
  notes text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_carer_wellbeing_user on public.carer_wellbeing(user_id);
alter table public.carer_wellbeing enable row level security;
drop policy if exists "carer_wellbeing_select_own" on public.carer_wellbeing;
create policy "carer_wellbeing_select_own" on public.carer_wellbeing for select using (user_id = auth.uid());
drop policy if exists "carer_wellbeing_insert_own" on public.carer_wellbeing;
create policy "carer_wellbeing_insert_own" on public.carer_wellbeing for insert with check (user_id = auth.uid());
drop policy if exists "carer_wellbeing_update_own" on public.carer_wellbeing;
create policy "carer_wellbeing_update_own" on public.carer_wellbeing for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "carer_wellbeing_delete_own" on public.carer_wellbeing;
create policy "carer_wellbeing_delete_own" on public.carer_wellbeing for delete using (user_id = auth.uid());
drop trigger if exists trg_carer_wellbeing_updated on public.carer_wellbeing;
create trigger trg_carer_wellbeing_updated before update on public.carer_wellbeing for each row execute function public.set_updated_date();

-- AppFeedback -> app_feedback
create table if not exists public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rating numeric,
  message text,
  app_version text,
  submitted_at text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_app_feedback_user on public.app_feedback(user_id);
alter table public.app_feedback enable row level security;
drop policy if exists "app_feedback_select_own" on public.app_feedback;
create policy "app_feedback_select_own" on public.app_feedback for select using (user_id = auth.uid());
drop policy if exists "app_feedback_insert_own" on public.app_feedback;
create policy "app_feedback_insert_own" on public.app_feedback for insert with check (user_id = auth.uid());
drop policy if exists "app_feedback_update_own" on public.app_feedback;
create policy "app_feedback_update_own" on public.app_feedback for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "app_feedback_delete_own" on public.app_feedback;
create policy "app_feedback_delete_own" on public.app_feedback for delete using (user_id = auth.uid());
drop trigger if exists trg_app_feedback_updated on public.app_feedback;
create trigger trg_app_feedback_updated before update on public.app_feedback for each row execute function public.set_updated_date();

-- AccountDeletionRequest -> account_deletion_requests
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  user_email text,
  requested_at text,
  status text default 'pending',
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index if not exists idx_account_deletion_requests_user on public.account_deletion_requests(user_id);
alter table public.account_deletion_requests enable row level security;
drop policy if exists "account_deletion_requests_select_own" on public.account_deletion_requests;
create policy "account_deletion_requests_select_own" on public.account_deletion_requests for select using (user_id = auth.uid());
drop policy if exists "account_deletion_requests_insert_own" on public.account_deletion_requests;
create policy "account_deletion_requests_insert_own" on public.account_deletion_requests for insert with check (user_id = auth.uid());
drop policy if exists "account_deletion_requests_update_own" on public.account_deletion_requests;
create policy "account_deletion_requests_update_own" on public.account_deletion_requests for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "account_deletion_requests_delete_own" on public.account_deletion_requests;
create policy "account_deletion_requests_delete_own" on public.account_deletion_requests for delete using (user_id = auth.uid());
drop trigger if exists trg_account_deletion_requests_updated on public.account_deletion_requests;
create trigger trg_account_deletion_requests_updated before update on public.account_deletion_requests for each row execute function public.set_updated_date();

