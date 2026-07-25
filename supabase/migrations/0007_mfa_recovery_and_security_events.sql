-- Recovery codes, the account-security log, and the auth rate-limit bucket.
--
-- Companion to 0006. 0006 arms a lock the moment a carer enrols a TOTP factor;
-- this migration is the safety valve and the audit trail that make arming it a
-- responsible thing to do.
--
-- Recovery matters more here than in most apps: KinCare rows are strictly
-- owner-scoped and there is no household/sharing model, so a carer who loses
-- their phone loses the only route to that child's medication schedule, court
-- dates and case notes — nobody can open it for them. Codes are single-use and
-- HASHED at rest; redeeming one strips the lost factor (via the `mfa-recovery-codes`
-- Edge Function) so the carer lands back in the graceful, never-enrolled state
-- and can re-enrol from a device they still have.
--
-- Idempotent / re-runnable. Run after 0006.

set check_function_bodies = off;

-- =====================================================================
-- 1. MFA RECOVERY CODES  (service-role only — no client policies at all)
--
--    Rows are written and read ONLY by the mfa-recovery-codes Edge Function
--    using the service-role key. RLS is enabled with deliberately ZERO policies,
--    so `authenticated` and `anon` are denied outright. The explicit REVOKE below
--    is belt-and-braces: 0004 set default privileges that would otherwise hand
--    `authenticated` blanket DML on every new public table.
--
--    FORCE row level security is deliberately NOT set, and the reason matters.
--    FORCE applies the policies to the table's OWNER as well — and the owner is
--    exactly who mfa_recovery_codes_remaining() below runs as, being SECURITY
--    DEFINER. With FORCE on and no policies to match, that function counts rows
--    it is not allowed to see and returns 0. Not an error: zero. Forever. A carer
--    with ten unused codes would be told on the Settings screen that they have
--    none left — which either pushes them to burn a regeneration they did not
--    need, or convinces them there is no way back in and talks them out of
--    two-step verification altogether.
--
--    Nothing is lost by dropping it. The browser roles hold no privilege on this
--    table at all (the REVOKE below), so RLS is their second lock, not their
--    first, and the service-role Edge Function bypasses RLS either way.
-- =====================================================================
create table if not exists public.mfa_recovery_codes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  -- pbkdf2$sha256$<iterations>$<b64 salt>$<b64 hash>. Never a plaintext code.
  code_hash    text not null,
  used_at      timestamptz,
  created_date timestamptz not null default now()
);

alter table public.mfa_recovery_codes enable row level security;
-- Explicit `no force` rather than an omitted line: this migration is re-runnable
-- and an earlier apply may already have forced it.
alter table public.mfa_recovery_codes no force row level security;
revoke all on public.mfa_recovery_codes from anon, authenticated;

create index if not exists idx_mfa_recovery_codes_unused
  on public.mfa_recovery_codes (user_id) where used_at is null;

-- A carer may see HOW MANY codes they have left without ever reading a hash.
create or replace function public.mfa_recovery_codes_remaining()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
    from public.mfa_recovery_codes
   where user_id = auth.uid()
     and used_at is null;
$$;
revoke all on function public.mfa_recovery_codes_remaining() from public, anon;
grant execute on function public.mfa_recovery_codes_remaining() to authenticated, service_role;

-- =====================================================================
-- 2. ACCOUNT SECURITY LOG
--
--    Supabase exposes no client-readable list of live sessions, so this is a
--    record of security-relevant EVENTS (sign-ins, factor changes, code use) —
--    not a device list, and not a session list. Rows are written by the KinCare
--    client, so they are advisory: an attacker driving the REST API directly
--    simply will not write one. It is still the cheapest way for a carer to
--    notice "signed in from a browser I don't recognise".
--
--    Owner may read and append. No update or delete policy, and the privileges
--    are revoked too, so an entry cannot be edited or erased after the fact.
-- =====================================================================
create table if not exists public.auth_security_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event        text not null,
  device_label text,
  user_agent   text,
  occurred_at  timestamptz not null default now(),
  constraint auth_security_events_event_check check (event in (
    'sign_in',
    'mfa_enrolled',
    'mfa_removed',
    'recovery_codes_generated',
    'recovery_code_used',
    'signed_out_other_devices'
  ))
);

create index if not exists idx_auth_security_events_user
  on public.auth_security_events (user_id, occurred_at desc);

alter table public.auth_security_events enable row level security;

drop policy if exists "auth_security_events_select_own" on public.auth_security_events;
create policy "auth_security_events_select_own" on public.auth_security_events
  for select using (user_id = auth.uid());

drop policy if exists "auth_security_events_insert_own" on public.auth_security_events;
create policy "auth_security_events_insert_own" on public.auth_security_events
  for insert with check (user_id = auth.uid());

-- Append-only: no policy AND no privilege for update/delete.
revoke update, delete on public.auth_security_events from authenticated;

-- Bound the log without pg_cron: after each insert, keep the newest 50 entries
-- for that carer. SECURITY DEFINER because `authenticated` has no DELETE here.
create or replace function public.trim_auth_security_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.auth_security_events e
   where e.user_id = new.user_id
     and e.id not in (
       select id from public.auth_security_events
        where user_id = new.user_id
        order by occurred_at desc
        limit 50
     );
  return null;
end;
$$;
revoke all on function public.trim_auth_security_events() from public, anon, authenticated;

drop trigger if exists trg_auth_security_events_trim on public.auth_security_events;
create trigger trg_auth_security_events_trim
  after insert on public.auth_security_events
  for each row execute function public.trim_auth_security_events();

-- =====================================================================
-- 3. AUTH RATE LIMITS  (service-role only)
--
--    Token bucket fronting the recovery-code redeem endpoint. Redeeming is the
--    one place a caller holding only a password (aal1) can act on the second
--    factor, so it must not be brute-forceable.
-- =====================================================================
create table if not exists public.auth_rate_limits (
  id                uuid primary key default gen_random_uuid(),
  bucket            text not null,
  subject           text not null,
  count             integer not null default 0,
  window_started_at timestamptz not null default now(),
  unique (bucket, subject)
);

alter table public.auth_rate_limits enable row level security;
alter table public.auth_rate_limits force  row level security;
revoke all on public.auth_rate_limits from anon, authenticated;
