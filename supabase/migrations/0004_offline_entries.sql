-- Entries added without a connection, sent once there is one.
-- Run in Supabase → SQL Editor, or with `npx supabase db push`, BEFORE deploying the
-- app version that calls `sync_entry`. Older app versions keep working.
--
-- The same entry can arrive twice: the first reply was lost, so the device sends it
-- again, perhaps days later. By then it may have been edited or deleted on another
-- device, so it must not be written a second time. Each entry leaves a receipt, in the
-- same transaction, and one that already has a receipt is skipped.

begin;

create table public.synced_entries (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  -- The expense's id, or the ledger entry's for gave, got and credit. No foreign key:
  -- the receipt has to outlive an entry that is deleted.
  entry_id   uuid not null,
  synced_at  timestamptz not null default now(),
  primary key (user_id, entry_id)
);

alter table public.synced_entries enable row level security;
create policy "own rows: select" on public.synced_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: insert" on public.synced_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "live session" on public.synced_entries as restrictive
  for all to authenticated
  using ((select private.session_is_live())) with check ((select private.session_is_live()));

-- ─────────────────────────────────────────────────────────────
-- Writes one entry, once. True: written now. False: it was already written before.
-- ─────────────────────────────────────────────────────────────
create function public.sync_entry(
  p_entry_id       uuid,
  p_kind           text,                          -- 'expense', 'credit', 'gave' or 'got'
  p_amount         numeric,
  p_date           date,
  p_created_at     timestamptz,                   -- when it was added on the device
  p_note           text default null,
  p_contact_id     uuid default null,
  p_category_id    uuid default null,
  p_payment_method public.payment_method default null
)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  -- Entries of one day are listed in the order they were added. A device whose clock
  -- is ahead can't put one in the future.
  v_created_at timestamptz := least(coalesce(p_created_at, now()), now());
begin
  insert into public.synced_entries (entry_id) values (p_entry_id) on conflict do nothing;
  if not found then
    return false;
  end if;

  if p_kind = 'expense' then
    insert into public.expenses (id, category_id, amount, expense_date, payment_method, note, created_at)
    values (p_entry_id, p_category_id, p_amount, p_date, p_payment_method, p_note, v_created_at);
  elsif p_kind in ('gave', 'got') then
    insert into public.ledger_entries (id, contact_id, type, amount, entry_date, note, created_at)
    values (p_entry_id, p_contact_id, p_kind::public.ledger_type, p_amount, p_date, p_note, v_created_at);
  elsif p_kind = 'credit' then
    insert into public.ledger_entries (id, contact_id, type, amount, entry_date, note, created_at)
    values (p_entry_id, p_contact_id, 'got', p_amount, p_date, p_note, v_created_at);
    insert into public.expenses (category_id, amount, expense_date, payment_method, note, ledger_entry_id, created_at)
    values (p_category_id, p_amount, p_date, 'credit', p_note, p_entry_id, v_created_at);
  else
    raise exception 'unknown kind of entry' using errcode = '22023';
  end if;

  return true;
end $$;

revoke all on function public.sync_entry(uuid, text, numeric, date, timestamptz, text, uuid, uuid, public.payment_method) from public, anon;
grant execute on function public.sync_entry(uuid, text, numeric, date, timestamptz, text, uuid, uuid, public.payment_method) to authenticated;

-- Tell the API about the new function straight away.
notify pgrst, 'reload schema';

commit;
