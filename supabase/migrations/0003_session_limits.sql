-- Sessions that end by themselves.
-- Run in Supabase → SQL Editor, or with `npx supabase db push`, right before deploying
-- the app version that calls `start_session`. Until that version is live, the old one
-- shows empty pages (nothing is lost). Everyone has to sign in again afterwards.
--
--                          ends after no use for    always ends after
--   default                1 hour                   24 hours
--   "Keep me signed in"    7 days                   30 days
--
-- The limits live here and not only in the app, so a stolen token can't get around
-- them by calling the Supabase API directly.

begin;

-- Not exposed by the API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table private.session_state (
  session_id   uuid primary key references auth.sessions on delete cascade,
  keep         boolean not null,
  last_seen_at timestamptz not null default now()
);
alter table private.session_state enable row level security;
revoke all on private.session_state from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Is the caller's session still within its limits? A session that was signed out
-- has no auth.sessions row, so it stops at once instead of when its token expires.
-- ─────────────────────────────────────────────────────────────
create function private.session_is_live()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.sessions s
    join private.session_state st on st.session_id = s.id
    where s.id = (auth.jwt() ->> 'session_id')::uuid
      and s.user_id = auth.uid()
      and s.created_at    > now() - case when st.keep then interval '30 days' else interval '24 hours' end
      and st.last_seen_at > now() - case when st.keep then interval '7 days'  else interval '1 hour'   end
  );
$$;
revoke all on function private.session_is_live() from public, anon;
grant execute on function private.session_is_live() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Called right after signing in. Only a session that just began can be started, and
-- only once: the choice can't be changed later, and an ended session can't come back.
-- ─────────────────────────────────────────────────────────────
create function public.start_session(p_keep boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into private.session_state (session_id, keep)
  select s.id, coalesce(p_keep, false)
  from auth.sessions s
  where s.id = (auth.jwt() ->> 'session_id')::uuid
    and s.user_id = auth.uid()
    and s.created_at > now() - interval '5 minutes'
  on conflict (session_id) do nothing;

  return private.session_is_live();
end $$;

-- ─────────────────────────────────────────────────────────────
-- Counts as use, and says whether the session is still live (false: sign in again).
-- Writes at most once a minute.
-- ─────────────────────────────────────────────────────────────
create function public.touch_session()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.session_is_live() then
    return false;
  end if;

  update private.session_state
  set last_seen_at = now()
  where session_id = (auth.jwt() ->> 'session_id')::uuid
    and last_seen_at < now() - interval '1 minute';

  return true;
end $$;

-- The same answer without counting as use.
create function public.session_is_live()
returns boolean language sql stable security invoker set search_path = '' as $$
  select private.session_is_live();
$$;

revoke all on function public.start_session(boolean) from public, anon;
revoke all on function public.touch_session()        from public, anon;
revoke all on function public.session_is_live()      from public, anon;
grant execute on function public.start_session(boolean) to authenticated;
grant execute on function public.touch_session()        to authenticated;
grant execute on function public.session_is_live()      to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Every table: the session must be live, on top of the existing "own rows" policies.
-- A new table needs this policy too.
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles', 'contacts', 'ledger_entries', 'expense_categories', 'expenses'] loop
    execute format('create policy "live session" on public.%I as restrictive for all to authenticated using ((select private.session_is_live())) with check ((select private.session_is_live()))', t);
  end loop;
end $$;

-- Sessions from before this change have no limits, so end them all.
delete from auth.sessions;

notify pgrst, 'reload schema';

commit;
