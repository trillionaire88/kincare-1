-- Server-side enforcement of the per-plan child limit.
--
-- Until now the cap was enforced only in the client (src/lib/plans.js), so a
-- free-tier user could bypass the paywall by calling the REST API directly.
-- RLS cannot express "count(*) < limit" cheaply, so the limit is enforced by a
-- BEFORE INSERT trigger that reads the owner's plan from public.profiles.
--
-- The limit is mirrored in src/lib/plans.js (PLAN_LIMITS). Keep the two in sync:
-- this function is the authoritative one; the client copy is UX only.

set check_function_bodies = off;

create or replace function public.plan_max_children(plan_id text)
returns integer
language sql
immutable
as $$
  -- null == unlimited
  select case coalesce(plan_id, 'free')
           when 'pro' then null
           when 'org' then null
           else 1
         end::integer;
$$;

create or replace function public.enforce_child_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_plan   text;
  max_children integer;
  current_count integer;
begin
  -- Lock the owner's profile row so two concurrent inserts cannot both pass the
  -- count check and land the user over their cap.
  select plan into owner_plan
    from public.profiles
   where id = new.user_id
     for update;

  max_children := public.plan_max_children(owner_plan);

  -- Unlimited plan: nothing to enforce.
  if max_children is null then
    return new;
  end if;

  select count(*) into current_count
    from public.children
   where user_id = new.user_id;

  if current_count >= max_children then
    raise exception
      'CHILD_LIMIT_REACHED: the % plan allows % child record(s).',
      coalesce(owner_plan, 'free'), max_children
      using errcode = 'check_violation',
            hint = 'Upgrade to Pro for unlimited children.';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_child_limit() from public, anon, authenticated;

drop trigger if exists trg_children_enforce_limit on public.children;
create trigger trg_children_enforce_limit
  before insert on public.children
  for each row execute function public.enforce_child_limit();
