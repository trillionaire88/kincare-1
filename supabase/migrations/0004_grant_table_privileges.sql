-- Grant Data API privileges to the PostgREST roles.
--
-- CRITICAL: migration 0001 created every table with RLS policies but never
-- GRANTed table privileges to the `authenticated` role. Supabase's current
-- default does NOT auto-expose new public tables to the Data API roles
-- (see the auto_expose_new_tables note in supabase/config.toml), so PostgREST
-- returned 403 Forbidden on EVERY read and write — the app was non-functional
-- end to end even though auth succeeded. RLS still constrains rows; these grants
-- only make the tables reachable so the row policies can be evaluated.
--
-- anon deliberately gets nothing: all data access in KinCare is authenticated.

do $$
declare
  t text;
begin
  for t in
    select tablename
      from pg_tables
     where schemaname = 'public'
  loop
    execute format(
      'grant select, insert, update, delete on public.%I to authenticated',
      t
    );
    -- service_role backs the Stripe webhook / server-side jobs.
    execute format(
      'grant select, insert, update, delete on public.%I to service_role',
      t
    );
  end loop;
end $$;

-- Any current or future sequences (none today — all PKs are uuids — but keep
-- the app functional if a serial column is ever added).
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Ensure tables created by future migrations are reachable without repeating
-- this block. Applies to objects created by the migration/admin role.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
