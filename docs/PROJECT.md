# HisabNex — Project Document

> A personal credit ledger and expense tracker in one web app.

**Status:** Phase 0 done (scaffold) · **Last updated:** 2026-12-10

---

## 1. Overview

HisabNex helps a user keep track of two things:

1. **Credit ledger (হিসাব খাতা):** who owes them money, and whom they owe. Every "Gave money", "Got money" or "On credit" transaction is recorded against a contact, and the app keeps a running balance per contact.
2. **Expenses:** day-to-day personal spending, grouped by category, with monthly summaries.

A dashboard combines both, so the user can see their whole money picture at a glance.

### Goals

- Record a transaction in a few seconds, on mobile or desktop.
- Always show correct balances: per contact, in total, and per month.
- Keep each user's data private and secure.
- Be pleasant to use, with a clean UI and subtle motion.

### Non-goals (for v1)

- Multi-currency conversion
- Bank or mobile-wallet sync (bKash, Nagad, etc.)
- Shared or multi-user ledgers (a business with staff)
- Invoicing or inventory

---

## 2. Tech Stack

| Layer          | Choice                                   | Why |
|----------------|------------------------------------------|-----|
| Framework      | **Next.js** (App Router)                 | Server Components, Server Actions, file-based routing |
| Language       | **TypeScript** (strict)                  | Type safety end to end |
| Styling        | **Tailwind CSS**                         | Fast, consistent styling |
| UI components  | **shadcn/ui** (Radix + Tailwind)         | Accessible, customizable components we own |
| Animation      | **GSAP** (`@gsap/react`)                 | Page transitions, count-up numbers, list reveals |
| Backend / DB   | **Supabase** (Postgres + Auth + RLS)     | Managed Postgres, built-in auth, row-level security |
| Supabase SDK   | `@supabase/ssr`, `@supabase/supabase-js` | Cookie-based auth for the App Router |
| Forms          | `react-hook-form` + `zod`                | Validation shared by client and server |
| Charts         | `recharts` (via shadcn charts)           | Expense breakdowns and trends |
| Dates          | `date-fns`                               | Formatting and month ranges |
| Hosting        | Vercel (app) + Supabase Cloud (DB)       | Zero-config deploys |

**Default currency:** BDT (৳). Amounts are stored as `numeric(14,2)`.

---

## 3. Features

### 3.1 Authentication
- Sign in with email and password (Supabase Auth).
- Access is private: public sign-up is off in Supabase, and the owner creates each account in the dashboard. See "Managing access" in the README.
- Users can change their password in Settings, or reset a forgotten one with an emailed link (`/forgot-password`, then `/reset-password`). The Supabase setup is in the README.
- Protected routes are enforced by `src/proxy.ts` (Next.js 16 renamed `middleware` to `proxy`), so signed-out users are redirected to `/login`.
- A profile row is created with each new account (name, default currency).

### 3.2 Credit Ledger
- **Contacts:** create, edit, archive. Fields: name, phone (optional), note.
- **Ledger entries** against a contact:
  - `gave` (button: **Gave money**): balance goes up. Shown as **"You lent"**, or **"You paid back"** if I owed them just before.
  - `got` (button: **Got money**): balance goes down. Shown as **"They paid you back"** if they owed me just before, otherwise **"You borrowed"**.
  - The entry sheet shows a hint for each kind and a live preview of the balance, e.g. "You owe ৳170 → All settled".
  - Fields: amount, date, note, optional due date.
- **Bought on credit (বাকিতে কেনা):** the most common case, e.g. tea or cigarettes from a shop, paid later. One "On credit" entry writes two linked rows in one call (`add_credit_purchase`):
  - a `got` ledger entry against the shop, so "You owe" goes up;
  - an expense with payment method `credit` and a category, linked by `expenses.ledger_entry_id`, so it counts as spending on the day it was bought.
  - Paying the shop later is a plain `gave` entry. It settles the balance and is **not** a second expense.
- **Balances:**
  - Per-contact running balance. Positive means "Owes you", negative means "You owe". Totals read "Owed to you" and "You owe".
  - Totals across all contacts: **Total receivable** and **Total payable**.
- **Contact statement:** a chronological list with a running balance column.
- Search and filter contacts; sort by balance or last activity.

### 3.3 Expense Tracker
- **Expenses:** amount, category, date, note, payment method (cash, card, mobile wallet, bank, or on credit).
- **Categories:** a default set (Food, Transport, Bills, Rent, Shopping, Health, Entertainment, Tea & snacks, Cigarettes, Other) plus user-defined ones with a color and icon.
- **Views:** list by month, filter by category or method, monthly total.
- **Insights:** category breakdown (donut chart), daily or monthly trend (bar chart).
- Optional **monthly budget** per category, with a progress indicator (v1.1).

### 3.4 Dashboard
- Cards: Total receivable · Total payable · This month's expenses · Net position.
- Recent activity feed (ledger and expenses combined).
- Quick-add buttons: "+ Ledger entry", "+ Expense".
- GSAP: numbers count up and cards appear one after another.

---

## 4. Data Model (Supabase / Postgres)

All tables have a `user_id uuid references auth.users` column and **Row Level Security** enabled, with the policy `user_id = auth.uid()` for select, insert, update and delete.

```sql
-- profiles
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text,
  currency    text not null default 'BDT',
  created_at  timestamptz not null default now()
);

-- contacts (ledger parties)
create table contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade,
  name        text not null,
  phone       text,
  note        text,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ledger_entries
create type ledger_type as enum ('gave', 'got');

create table ledger_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade,
  contact_id  uuid not null references contacts on delete cascade,
  type        ledger_type not null,
  amount      numeric(14,2) not null check (amount > 0),
  entry_date  date not null default current_date,
  due_date    date,
  note        text,
  created_at  timestamptz not null default now()
);

-- expense_categories
create table expense_categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade,
  name        text not null,
  color       text,
  icon        text,
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

-- expenses
create type payment_method as enum ('cash', 'card', 'mobile_wallet', 'bank', 'other', 'credit');

create table expenses (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users on delete cascade,
  category_id    uuid references expense_categories on delete set null,
  amount         numeric(14,2) not null check (amount > 0),
  expense_date   date not null default current_date,
  payment_method payment_method not null default 'cash',
  note           text,
  ledger_entry_id uuid unique references ledger_entries on delete cascade, -- credit purchase
  created_at     timestamptz not null default now(),
  check ((payment_method = 'credit') = (ledger_entry_id is not null))
);

-- contact balances view (positive = they owe me)
create view contact_balances with (security_invoker = true) as
select c.id as contact_id, c.user_id, c.name,
       coalesce(sum(case when e.type = 'gave' then e.amount else -e.amount end), 0) as balance,
       max(e.entry_date) as last_activity
from contacts c
left join ledger_entries e on e.contact_id = c.id
group by c.id;
```

**Indexes:** `ledger_entries (user_id, contact_id, entry_date)`, `expenses (user_id, expense_date)`.

**Triggers:** on a new `auth.users` row, insert into `profiles` and seed the default `expense_categories`.

---

## 5. Application Structure

```
hisabnex/
├─ docs/                     # project documentation (this file)
├─ supabase/
│  └─ migrations/            # SQL migrations
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/       # sign in
│  │  ├─ (app)/
│  │  │  ├─ dashboard/
│  │  │  ├─ ledger/          # contacts list
│  │  │  │  └─ [contactId]/  # contact statement
│  │  │  ├─ expenses/
│  │  │  ├─ categories/
│  │  │  └─ settings/
│  │  └─ layout.tsx
│  ├─ components/
│  │  ├─ ui/                 # shadcn components
│  │  ├─ ledger/
│  │  ├─ expenses/
│  │  └─ motion/             # GSAP wrappers (FadeIn, CountUp, Stagger)
│  ├─ lib/
│  │  ├─ supabase/           # server.ts, client.ts, middleware.ts
│  │  ├─ validations/        # zod schemas
│  │  └─ format.ts           # currency/date helpers
│  ├─ actions/               # Server Actions (ledger, expenses, contacts)
│  └─ types/database.ts      # generated Supabase types
├─ src/proxy.ts            # auth session refresh + route guard (Next 16 name for middleware)
└─ .env.local                # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

### Routes

| Route                    | Purpose |
|--------------------------|---------|
| `/login`                 | Sign in |
| `/forgot-password`       | Ask for a password reset link |
| `/reset-password`        | Set a new password from the emailed link |
| `/dashboard`             | Overview cards, recent activity |
| `/ledger`                | Contacts with balances, totals |
| `/ledger/[contactId]`    | Contact statement, add entry |
| `/expenses`              | Monthly expense list, filters, charts |
| `/categories`            | Manage expense categories |
| `/settings`              | Profile, currency |

---

## 6. UI / UX Principles

**Visual direction: "Frost" liquid glass** (chosen 2026-12-10 from three directions; mockups: https://claude.ai/artifact/UBKnbMr6SjPJFrCaeDnXLN).

The app has since moved to a **flat** design (solid cards, 1px borders, no blur) with eight color themes. The colors live in `src/app/globals.css` and the list of themes in `src/lib/themes.ts`.

| Theme    | Saved as   | Page      | Card      | Primary   |
|----------|------------|-----------|-----------|-----------|
| Paper    | `light`    | `#efefef` | `#f9f9f9` | `#111111` |
| Lavender | `lavender` | `#ebe7f5` | `#f8f6fc` | `#6239b5` |
| Sand     | `sand`     | `#f1e9da` | `#fbf6ec` | `#85480c` |
| Blossom  | `blossom`  | `#f7e6ec` | `#fdf5f8` | `#a81e6b` |
| Lime     | `dark`     | `#0a0a0a` | `#1a1a1a` | `#7ed957` |
| Ocean    | `ocean`    | `#081220` | `#12203a` | `#6cb2ff` |
| Plum     | `plum`     | `#140a1c` | `#231430` | `#e08bff` |
| Ember    | `ember`    | `#150d08` | `#251811` | `#ffab4a` |

- Until someone picks a theme, the app matches their device: Paper in light mode, Lime in dark mode. The choice is saved on the device.
- A theme changes every color. Greens and reds shift shade but stay green and red, because they carry meaning. Saved category colors are tinted when drawn (`themed()` in `themes.ts`), never rewritten.
- To add a theme: add a block to `globals.css` and an entry to `themes.ts`, and copy its colors to `public/offline.html`. If its page is dark, also add it to the `dark` variant in `globals.css` and to `THEMES` in `src/components/ui/chart.tsx`.

- Glass is for the **control layer** (tab bar, sidebar, top bars, sheets, segmented controls, buttons). Lists and numbers sit on calmer `card` surfaces.
- `prefers-reduced-transparency` swaps glass for solid surfaces.
- Font: Inter, tabular numbers for all amounts. Currency: ৳ with South-Asian grouping (৳1,00,000).
- UI is built first on **dummy data** from `src/lib/data/`; screens never import mock data directly, so Supabase can replace it later.
- Mobile-first layout: bottom nav on mobile, sidebar on desktop.
- Color for meaning: **green** for "owes you", **red** for "you owe", neutral for expenses.
- Quick add happens in a shadcn `Dialog` on desktop and a `Drawer` on mobile.
- Color themes switch through `next-themes` (`data-theme` on `<html>`).
- Motion is subtle and respects `prefers-reduced-motion`. All GSAP code runs in client components through `useGSAP`.

---

## 7. Security

- RLS on every table. The anon key is safe in the client only because RLS is enforced.
- All mutations go through Server Actions with zod validation.
- The service-role key is never exposed to the client and isn't needed in v1.

---

## 8. Roadmap

### Phase 0: Setup
- [x] Scaffold Next.js 16 + TypeScript + Tailwind v4
- [x] Install shadcn/ui (Radix, Nova preset), GSAP, Supabase SDKs
- [x] `git init`, ESLint config
- [x] Supabase client helpers + auth proxy (`src/proxy.ts`)
- [x] SQL migration written (`supabase/migrations/0001_init.sql`)

### Phase 1: Auth & Schema
- [ ] SQL migrations (tables, RLS, view, triggers)
- [ ] Login page
- [ ] App shell (sidebar / bottom nav, theme picker)

### Phase 2: Credit Ledger
- [ ] Contacts CRUD
- [ ] Ledger entries (gave / got / bought on credit)
- [ ] Balances, totals, contact statement

### Phase 3: Expenses
- [ ] Categories (defaults + custom)
- [ ] Expenses CRUD, monthly list, filters
- [ ] Charts (category breakdown, trend)

### Phase 4: Dashboard & Polish
- [ ] Dashboard cards + recent activity
- [ ] GSAP animations
- [ ] Empty states, loading skeletons, error handling
- [ ] Deploy to Vercel

### Phase 5: Installable app (PWA)
- [x] Manifest, icons, shortcuts, install option in Settings
- [x] Offline page and banner, saves sent again on reconnect
- [ ] Test on a real Android phone and iPhone

### Later (v1.1+)
- Push reminders for due dates
- Add entries while offline, with sync
- Budgets per category
- Due-date reminders for ledger entries
- CSV / PDF export of statements
- Share a statement with a contact (read-only link)
- Bangla language support

---

## 9. Open Questions

> The full schema, including RLS policies, triggers and default categories, is in `supabase/migrations/0001_init.sql`. That file is the source of truth if it differs from section 4.


- ~~Supabase project~~: decided to use placeholders in `.env.local` for now. The proxy skips auth until real keys are set.
- ~~Auth method~~: email + password, with accounts created by the owner.
- Should expenses paid with lent money link to ledger entries? (v1: no, they stay separate.)
