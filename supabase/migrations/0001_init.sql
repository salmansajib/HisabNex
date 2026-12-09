-- HisabNex initial schema
-- Run in Supabase → SQL Editor, or with `npx supabase db push`.

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────
create type public.ledger_type as enum ('gave', 'got');
-- 'credit': bought on credit (বাকি). The debt lives in a linked ledger entry.
create type public.payment_method as enum ('cash', 'card', 'mobile_wallet', 'bank', 'other', 'credit');

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text,
  currency    text not null default 'BDT',
  created_at  timestamptz not null default now()
);

create table public.contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  phone       text,
  note        text,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.ledger_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  contact_id  uuid not null references public.contacts on delete cascade,
  type        public.ledger_type not null,
  amount      numeric(14,2) not null check (amount > 0),
  entry_date  date not null default current_date,
  due_date    date,
  note        text,
  created_at  timestamptz not null default now()
);

create table public.expense_categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  color       text,
  icon        text,
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

create table public.expenses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  category_id    uuid references public.expense_categories on delete set null,
  amount         numeric(14,2) not null check (amount > 0),
  expense_date   date not null default current_date,
  payment_method public.payment_method not null default 'cash',
  note           text,
  -- Set for a credit purchase: the 'got' ledger entry that records what I owe the shop.
  ledger_entry_id uuid unique references public.ledger_entries on delete cascade,
  created_at     timestamptz not null default now(),
  check ((payment_method = 'credit') = (ledger_entry_id is not null))
);

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
create index contacts_user_idx        on public.contacts (user_id);
create index ledger_entries_user_idx  on public.ledger_entries (user_id, contact_id, entry_date);
create index expenses_user_date_idx   on public.expenses (user_id, expense_date);
create index expenses_category_idx    on public.expenses (category_id);
-- ledger_entry_id is unique, so it already has an index.

-- ─────────────────────────────────────────────────────────────
-- Row Level Security: every user sees only their own rows
-- ─────────────────────────────────────────────────────────────
alter table public.profiles           enable row level security;
alter table public.contacts           enable row level security;
alter table public.ledger_entries     enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses           enable row level security;

create policy "own profile: select" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

do $$
declare t text;
begin
  foreach t in array array['contacts', 'ledger_entries', 'expense_categories', 'expenses'] loop
    execute format('create policy "own rows: select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- A ledger entry must point at a contact owned by the same user.
create or replace function public.check_ledger_contact_owner()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from public.contacts c where c.id = new.contact_id and c.user_id = new.user_id
  ) then
    raise exception 'contact does not belong to user';
  end if;
  return new;
end $$;

create trigger ledger_entries_contact_owner
  before insert or update on public.ledger_entries
  for each row execute function public.check_ledger_contact_owner();

-- A credit purchase must point at one of the same user's 'got' entries.
create or replace function public.check_expense_ledger_entry()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.ledger_entry_id is not null and not exists (
    select 1 from public.ledger_entries e
    where e.id = new.ledger_entry_id and e.user_id = new.user_id and e.type = 'got'
  ) then
    raise exception 'credit purchase must link to the user''s own ''got'' entry';
  end if;
  return new;
end $$;

create trigger expenses_ledger_entry_owner
  before insert or update on public.expenses
  for each row execute function public.check_expense_ledger_entry();

-- ─────────────────────────────────────────────────────────────
-- Credit purchase (বাকিতে কেনা): one call writes both rows, so the debt
-- and the spending can never get out of step.
--   ledger: 'got' entry against the shop  → "You'll give" goes up
--   expense: payment_method 'credit'      → counts as spending on the day bought
-- Paying the shop later is an ordinary 'gave' entry, not a new expense.
-- ─────────────────────────────────────────────────────────────
create or replace function public.add_credit_purchase(
  p_contact_id  uuid,
  p_category_id uuid,
  p_amount      numeric,
  p_date        date default current_date,
  p_note        text default null
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_entry uuid;
begin
  insert into public.ledger_entries (contact_id, type, amount, entry_date, note)
  values (p_contact_id, 'got', p_amount, p_date, p_note)
  returning id into v_entry;

  insert into public.expenses (category_id, amount, expense_date, payment_method, note, ledger_entry_id)
  values (p_category_id, p_amount, p_date, 'credit', p_note, v_entry);

  return v_entry;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Balances view (positive = they owe me / "you will get")
-- ─────────────────────────────────────────────────────────────
create view public.contact_balances with (security_invoker = true) as
select
  c.id       as contact_id,
  c.user_id,
  c.name,
  c.archived,
  coalesce(sum(case when e.type = 'gave' then e.amount else -e.amount end), 0)::numeric(14,2) as balance,
  max(e.entry_date) as last_activity
from public.contacts c
left join public.ledger_entries e on e.contact_id = c.id
group by c.id;

-- ─────────────────────────────────────────────────────────────
-- New user: create profile + default expense categories
-- ─────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');

  insert into public.expense_categories (user_id, name, color, icon) values
    (new.id, 'Food',          '#f97316', 'utensils'),
    (new.id, 'Transport',     '#3b82f6', 'bus'),
    (new.id, 'Bills',         '#eab308', 'receipt'),
    (new.id, 'Rent',          '#8b5cf6', 'home'),
    (new.id, 'Shopping',      '#ec4899', 'shopping-bag'),
    (new.id, 'Health',        '#10b981', 'heart-pulse'),
    (new.id, 'Entertainment', '#06b6d4', 'film'),
    (new.id, 'Tea & snacks',  '#b45309', 'coffee'),
    (new.id, 'Cigarettes',    '#84cc16', 'cigarette'),
    (new.id, 'Other',         '#737373', 'circle-ellipsis');

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
