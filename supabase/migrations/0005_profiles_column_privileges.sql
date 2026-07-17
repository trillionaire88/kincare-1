-- Lock down which columns of public.profiles an authenticated user may write.
--
-- CRITICAL (paywall bypass / privilege escalation): migration 0004 granted a
-- blanket `update` on every public table to `authenticated`, including
-- public.profiles. Combined with the row policy `profiles_update_own`
-- (using id = auth.uid()), any signed-in user could PATCH their own profile row
-- and set ANY column — including `plan`, `subscription_status`,
-- `stripe_customer_id` and `role`. Because the child-limit trigger
-- (0003_enforce_child_limit) trusts `profiles.plan`, a free-tier user could set
-- plan='pro' via the REST API and gain unlimited child records without paying;
-- setting `role` was a latent privilege-escalation vector.
--
-- Entitlement columns are the webhook's source of truth and must only ever be
-- written server-side by the Stripe webhook (which uses the service_role key and
-- bypasses these grants). Column-level UPDATE privileges are the correct tool:
-- Postgres checks column privileges on every column in the SET list, so the
-- client can only touch the app-owned onboarding/consent columns below.
--
-- The client legitimately updates exactly these three columns
-- (src/pages/Onboarding.jsx -> api.auth.updateMe): onboarding_complete,
-- terms_accepted_at, terms_version. Everything else on profiles is server-only.
--
-- Idempotent / re-runnable. Must run AFTER 0004 (filename order guarantees it).

-- Remove the over-broad table-level UPDATE granted in 0004.
revoke update on public.profiles from authenticated;

-- Re-grant UPDATE on only the columns the client is allowed to change.
grant update (onboarding_complete, terms_accepted_at, terms_version)
  on public.profiles to authenticated;

-- Defence in depth: authenticated never needs to DELETE or INSERT profiles.
-- The row is created by the security-definer handle_new_user() trigger on
-- signup, and there is deliberately no delete policy. Revoking these privileges
-- makes that explicit and removes any delete-then-reinsert escalation path.
revoke insert, delete on public.profiles from authenticated;
