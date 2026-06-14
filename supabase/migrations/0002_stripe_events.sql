-- Idempotency ledger for Stripe webhook processing (one row per Stripe event).
-- The webhook inserts the event id before acting; a unique violation => already
-- processed. No RLS policies: only the service role (server-side) touches it.
create table if not exists public.stripe_events (
  id text primary key,
  processed_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
-- (No policies => unreachable with the anon key; service role bypasses RLS.)
