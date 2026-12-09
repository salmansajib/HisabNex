# HisabNex

A personal credit ledger (হিসাব খাতা) and expense tracker in one web app.

HisabNex keeps track of who owes you money, whom you owe, and where your money goes each month. You can see all of it on one dashboard.

> **Status:** early development. The UI is built and runs on dummy data. Supabase auth and storage come next. See the [roadmap](docs/PROJECT.md#8-roadmap).

## Features

- **Credit ledger:** record *Gave money* and *Got money* entries against each contact. The app keeps a running balance per contact and shows totals for **Owed to you** and **You owe**.
- **Bought on credit (বাকিতে কেনা):** one entry records both the debt to the shop and the expense, so it counts as spending on the day you bought it. Paying the shop later settles the debt without counting the expense twice.
- **Contact statements:** a full history for each contact with a running balance.
- **Expenses:** track daily spending by category and payment method (cash, card, mobile wallet, bank, or on credit), with monthly totals and charts.
- **Dashboard:** summary cards, recent activity, and quick-add buttons.
- **Frost glass UI:** light and dark themes, built mobile-first (bottom tab bar on phones, sidebar on desktop), with subtle GSAP motion that respects `prefers-reduced-motion`.
- **BDT by default:** amounts are shown as ৳ with South Asian digit grouping (৳1,00,000).

## Tech stack

| Layer      | Choice |
|------------|--------|
| Framework  | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript |
| Styling    | Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (Radix) |
| Animation  | GSAP (`@gsap/react`) |
| Forms      | react-hook-form + zod |
| Charts     | Recharts |
| Backend    | [Supabase](https://supabase.com) (Postgres, Auth, row-level security) |

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- A Supabase project. This is optional for now, because the app runs on dummy data without one.

### Install and run

```bash
git clone https://github.com/salmansajib/HisabNex.git
cd HisabNex
npm install
cp .env.example .env.local
npm run dev
```

Then open <http://localhost:3000>.

### Environment variables

Fill these in `.env.local` from **Supabase → Project Settings → API**:

| Variable                        | Description |
|---------------------------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL`      | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key (`sb_publishable_…`) |

If you leave the placeholder values in place, the auth proxy is skipped and the app runs without a login.

### Database

The full schema is in [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). It covers the tables, row-level security policies, the `contact_balances` view, the sign-up trigger, and the default categories. To set up the database, run it in the Supabase SQL editor, or apply it with the Supabase CLI:

```bash
supabase db push
```

Every table is protected by row-level security, so each user can only see their own rows.

## Scripts

| Command         | What it does |
|-----------------|--------------|
| `npm run dev`   | Start the dev server |
| `npm run build` | Build for production |
| `npm start`     | Run the production build |
| `npm run lint`  | Run ESLint |

## Project structure

```
src/
├─ app/(app)/          # dashboard, ledger, ledger/[contactId], expenses, settings
├─ components/
│  ├─ ui/              # shadcn components
│  ├─ hisab/           # ledger and expense views and managers
│  ├─ quick-add/       # quick-add sheet (dialog on desktop, drawer on mobile)
│  ├─ shell/           # sidebar, tab bar, theme toggle
│  └─ motion/          # GSAP helpers (reveal, count-up)
├─ lib/
│  ├─ data/            # data layer (dummy data now, Supabase later)
│  ├─ supabase/        # browser/server clients, proxy helper
│  └─ validations/     # zod schemas
├─ types/database.ts   # database types
└─ proxy.ts            # session refresh and route guard (Next 16's middleware)
supabase/migrations/   # SQL schema
docs/PROJECT.md        # full project document
```

Screens only read data through `src/lib/data/`. That means Supabase can replace the dummy data later without changing any UI code.

## Documentation

See [`docs/PROJECT.md`](docs/PROJECT.md) for the full product spec: features, data model, UI principles, security notes, and the roadmap.
