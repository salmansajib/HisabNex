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
- **Color themes:** four dark ones, Nightfall (emerald, the default), Golden Hour (gold), Blue Hour (electric blue) and Starlight (white on true black), and three light ones, First Light (a gold sunrise over cream), Clear Sky (deep blue at the top) and Silver Lining (brushed silver with black and emerald). Built mobile-first (one floating dock for navigation on every screen), with subtle motion that respects `prefers-reduced-motion`.
- **Installable (PWA):** add it to a phone's home screen from **Settings → Install app**. Long-press the icon to add an entry straight away.
- **BDT by default:** amounts are shown as ৳ with South Asian digit grouping (৳1,00,000).

## Tech stack

| Layer      | Choice |
|------------|--------|
| Framework  | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript |
| Styling    | Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (Radix) |
| Animation  | CSS and GSAP (`@gsap/react`) |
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

The schema starts in [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), and later files change it. It covers the tables, row-level security policies, the `contact_balances` view, the new-user trigger, and the default categories. To set up the database, run every file in `supabase/migrations/` in order in the Supabase SQL editor, or apply it with the Supabase CLI:

```bash
supabase db push
```

Every table is protected by row-level security, so each user can only see their own rows.

## Managing access

HisabNex is private. There is no sign-up page: the owner creates each account in the Supabase dashboard.

**One-time setup.** Under **Authentication → Sign In / Providers**, turn off **Allow new users to sign up** and anonymous sign-ins. Leave the Email provider on. This setting is what blocks strangers. Removing the page alone does not, because Supabase's sign-up endpoint is public.

| Task | How |
|------|-----|
| Add someone | **Authentication → Users → Add user**. Enter their email and a random temporary password, and auto-confirm the user. Send the password privately and ask them to change it in **Settings → Account**. |
| Block someone | Ban the user in the same list, then end their open sessions with the first query below. |
| Remove someone | Delete the user. This also deletes all their contacts, ledger entries and expenses. |
| Forgotten password | They tap **Forgot password?** on the sign-in page and get a reset link by email (set up below). If email isn't working, run the second query below and send them the temporary password. |

Ending a session takes effect at once: the database refuses it on the next request.

### How long a sign-in lasts

| "Keep me signed in" | Ends after no use for | Always ends after |
|---------------------|-----------------------|-------------------|
| Off (default)       | 1 hour, or when the browser closes | 24 hours |
| On                  | 7 days                | 30 days |

- The limits are in `0003_session_limits.sql`, so they also hold for someone who calls the Supabase API with a stolen token. To change them, edit `private.session_is_live()` in a new migration, plus the matching times in `src/lib/supabase/cookies.ts` and `src/components/auth/idle-watch.tsx`.
- **Run `0003_session_limits.sql` right before deploying.** It signs everyone out, and until the new version is live the old one shows empty pages. Nothing is lost.
- **A new table needs the "live session" policy too**, next to its "own rows" policies. Copy it from that file.
- **Sign out** ends the session on this device. **Settings → Account → Sign out everywhere** ends all of them.
- The session cookies can't be read by page scripts, so use Supabase from the server only (`src/lib/supabase/server.ts`). In production builds they need HTTPS or localhost.

End a user's sessions (SQL Editor):

```sql
delete from auth.sessions
where user_id = (select id from auth.users where email = 'person@example.com');
```

Set a temporary password and end their sessions (SQL Editor):

```sql
begin;
update auth.users
set encrypted_password = extensions.crypt('TEMPORARY-PASSWORD', extensions.gen_salt('bf', 10)),
    updated_at = now()
where email = 'person@example.com';
delete from auth.sessions
where user_id = (select id from auth.users where email = 'person@example.com');
commit;
```

### Password reset emails

Password reset needs three settings in Supabase:

1. **Authentication → URL Configuration:** set **Site URL** to the deployed app's address, and add `http://localhost:3000/**` and `https://YOUR-DOMAIN/**` to **Redirect URLs**.
2. **Authentication → Emails → SMTP Settings:** connect your own email sender. The built-in one is only for testing: it sends a few emails an hour, and only to members of your Supabase organization.
3. **Authentication → Emails → Reset password:** point the template's link at the address below. The default link only opens in the browser that asked for it, so it fails when someone asks in the installed app and opens the email elsewhere.

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Reset password</a>
```

This link always opens the Site URL. To test on localhost, keep the default template or set the Site URL to `http://localhost:3000` for a while.

## Installed app and offline

- `public/sw.js` only shows `public/offline.html` when a page can't load. It never stores pages or balances on the device. It runs in production builds only: use `npm run build`, then `npm start`.
- Installing needs HTTPS (or localhost).
- If the connection drops while the app is open, page changes and saves wait and are sent again on reconnect (`experimental.useOffline` in `next.config.ts`). A waiting save is lost if the app is closed.
- A save can reach the server twice this way, so each new entry carries its own id and a repeat updates the same row. For credit purchases this needs `0002_idempotent_credit_purchase.sql`: **run it before deploying**, or saving a credit purchase fails.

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
│  ├─ shell/           # dock, account slot, theme picker
│  └─ motion/          # Sliding selection, count-up, GSAP setup
├─ lib/
│  ├─ data/            # data layer (dummy data now, Supabase later)
│  ├─ supabase/        # server client, session cookies, proxy helper
│  └─ validations/     # zod schemas
├─ types/database.ts   # database types
└─ proxy.ts            # session refresh and route guard (Next 16's middleware)
supabase/migrations/   # SQL schema
docs/PROJECT.md        # full project document
```

Screens only read data through `src/lib/data/`. That means Supabase can replace the dummy data later without changing any UI code.

## Documentation

See [`docs/PROJECT.md`](docs/PROJECT.md) for the full product spec: features, data model, UI principles, security notes, and the roadmap.
