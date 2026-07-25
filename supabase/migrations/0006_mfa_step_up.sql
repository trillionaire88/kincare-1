-- Server-enforced step-up authentication (MFA / AAL2) over the child-record tables.
--
-- CRITICAL: until now the only thing between a stolen access token and a child's
-- medications, court dates and caseworker notes was `user_id = auth.uid()`. A
-- phished password — or a token lifted from a shared or borrowed device — was a
-- complete compromise. PostgREST is a public endpoint, so a "enter your code"
-- screen in React is decorative: an attacker skips the SPA and calls the REST API
-- with the token directly. The second-factor check has to live where it cannot be
-- skipped, which is here.
--
-- Supabase signs the access token, so the `aal` claim inside it is trustworthy
-- when read from Postgres via auth.jwt(). That is the whole basis of this gate.
--
-- GRACEFUL BY CONSTRUCTION — read this before changing it. mfa_satisfied() is
-- true when the caller has NO verified factor, so applying this migration locks
-- nobody out: every carer on the platform today keeps working exactly as before.
-- ENROLLING a TOTP factor is what arms the lock, and only for that one carer.
-- Note "verified" precisely: a half-finished enrolment (status = 'unverified')
-- does NOT arm it, so a carer cannot strand themselves between scanning the QR
-- code and typing their first code. Removing the factor disarms it again.
-- An unconditional aal2 requirement would be a worse regression than the hole it
-- closes — in kinship care a locked-out carer cannot reach a child's medication
-- schedule, and no one else can reach it for them (see the recovery note below).
--
-- Idempotent / re-runnable. This ADDS restrictive policies, which Postgres ANDs
-- with the permissive owner policies from 0001; those are left untouched, so this
-- composes with history instead of rewriting it. Run after 0005.

set check_function_bodies = off;

-- =====================================================================
-- 1. ASSURANCE HELPERS
-- =====================================================================

-- aal2 (second factor verified) assertion, straight off the signed JWT.
create or replace function public.is_aal2()
returns boolean
language sql
stable
as $$ select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' $$;

-- The graceful gate: satisfied when the session is stepped up, OR when the caller
-- has no verified factor to step up to. SECURITY DEFINER because `authenticated`
-- cannot read auth.mfa_factors directly. It discloses nothing — the caller can
-- already list their own factors through the Auth API.
create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1
          from auth.mfa_factors f
         where f.user_id = auth.uid()
           and f.status = 'verified'
      );
$$;

-- These are called BY NAME from the policy expressions below, and a policy
-- expression is evaluated with the privileges of the querying role — so
-- `authenticated` genuinely needs EXECUTE here or every gated query would fail
-- with a permission error instead of a row filter.
revoke all on function public.is_aal2()       from public, anon;
revoke all on function public.mfa_satisfied() from public, anon;
grant execute on function public.is_aal2()       to authenticated, service_role;
grant execute on function public.mfa_satisfied() to authenticated, service_role;

-- =====================================================================
-- 2. THE GATE
--
-- Every table below holds child-identifying information, health/court records,
-- or third-party PII (caseworkers, contacts, household members).
--
-- Deliberately NOT gated, and why:
--   profiles                   -- api.auth.me() reads it on every page load and
--                                 the MFA screen itself renders behind it; gating
--                                 it would bounce the carer to /login in a loop.
--   auth_security_events       -- the carer must be able to see their own security
--                                 log while locked out (added in 0007).
--   carer_wellbeing            -- the carer's own self-care check-ins, not the
--                                 child's record.
--   app_feedback, support_requests, account_deletion_requests, stripe_events
--                              -- no child data; blocking a deletion request or a
--                                 support ticket behind MFA would be hostile.
-- =====================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'children',
    'medications',
    'medication_administrations',
    'health_appointments',
    'court_dates',
    'contact_visits',
    'caseworker_notes',
    'incidents',
    'daily_care_logs',
    'care_team_contacts',
    'household_members',
    'life_story_chapters',
    'memory_box_items',
    'things_about_me'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_require_mfa', t);
    -- RESTRICTIVE: ANDed with the permissive owner policies from 0001, never
    -- widening them. `for all` covers select/update/delete via USING and
    -- insert/update via WITH CHECK, so a stolen aal1 token can neither read a
    -- record nor quietly write one.
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated '
      'using (public.mfa_satisfied()) with check (public.mfa_satisfied())',
      t || '_require_mfa', t
    );
  end loop;
end $$;

-- =====================================================================
-- 3. RECOVERY (read this before enabling MFA in the hosted project)
--
-- KinCare RLS is strictly owner-scoped and there is no sharing/household model:
-- if a carer loses their authenticator, NOBODY else can reach that child's
-- records on their behalf. Hashed single-use recovery codes are therefore not
-- optional here — they live in 0007 plus the `mfa-recovery-codes` Edge Function,
-- and the enrolment flow issues them as its final, unskippable step.
-- =====================================================================
