-- Lets a credit purchase be sent twice without being recorded twice.
-- Run in Supabase → SQL Editor, or with `npx supabase db push`, BEFORE deploying
-- the app version that sends `p_entry_id`.
--
-- On a bad connection the save can succeed while its reply is lost, so the app sends
-- it again. The app now picks the ledger entry's id, and sending the same id again
-- updates that entry instead of adding another one. Older app versions, which don't
-- send an id, keep working.

begin;

-- A new parameter makes a new function, so drop the old one or calls become ambiguous.
drop function if exists public.add_credit_purchase(uuid, uuid, numeric, date, text);

create function public.add_credit_purchase(
  p_contact_id  uuid,
  p_category_id uuid,
  p_amount      numeric,
  p_date        date default current_date,
  p_note        text default null,
  p_entry_id    uuid default gen_random_uuid()
)
returns uuid language plpgsql security invoker set search_path = '' as $$
begin
  -- Row-level security also covers the update: another user's id is an error.
  insert into public.ledger_entries as e (id, contact_id, type, amount, entry_date, note)
  values (p_entry_id, p_contact_id, 'got', p_amount, p_date, p_note)
  on conflict (id) do update
    set contact_id = excluded.contact_id,
        type       = excluded.type,
        amount     = excluded.amount,
        entry_date = excluded.entry_date,
        note       = excluded.note;

  insert into public.expenses as x (category_id, amount, expense_date, payment_method, note, ledger_entry_id)
  values (p_category_id, p_amount, p_date, 'credit', p_note, p_entry_id)
  on conflict (ledger_entry_id) do update
    set category_id  = excluded.category_id,
        amount       = excluded.amount,
        expense_date = excluded.expense_date,
        note         = excluded.note;

  return p_entry_id;
end $$;

-- Tell the API about the new parameter straight away.
notify pgrst, 'reload schema';

commit;
