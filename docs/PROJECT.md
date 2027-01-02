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
| Animation      | CSS, and **GSAP** (`@gsap/react`)        | CSS for cards, lists, charts and dialogs; GSAP for the balance dial and its number |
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
- Sessions end by themselves: after 1 hour without use or 24 hours in total, or 7 and 30 days with "Keep me signed in". The database enforces this on every table. See "How long a sign-in lasts" in the README.
- A profile row is created with each new account (name, default currency).

### 3.2 Credit Ledger
- **Contacts:** create, edit, archive. Fields: name, phone (optional), note.
- **Ledger entries** against a contact:
  - `gave` (button: **Gave money**): balance goes up. Shown as **"You lent"**, or **"You paid back"** if I owed them just before.
  - `got` (button: **Got money**): balance goes down. Shown as **"They paid you back"** if they owed me just before, otherwise **"You borrowed"**.
  - The entry sheet shows a hint for each kind until a person is picked, then a live preview of the balance, e.g. "You owe ৳170 → All settled".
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
- Motion: cards and lists come in one after another, charts draw themselves, and selections slide to their new place.

---

## 4. Data Model (Supabase / Postgres)

All tables have a `user_id uuid references auth.users` column and **Row Level Security** enabled, with the policy `user_id = auth.uid()` for select, insert, update and delete. A second, restrictive policy ("live session") refuses sessions that have ended.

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

**Offline entries** (`0004_offline_entries.sql`): `synced_entries (user_id, entry_id, synced_at)` holds one receipt per synced entry. `sync_entry()` writes the receipt and the entry together, so sending an entry again changes nothing, even after it was edited or deleted.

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
│  │  └─ motion/             # useGlide (sliding selection), CountUp, GSAP setup
│  ├─ lib/
│  │  ├─ supabase/           # server.ts, proxy.ts, cookies.ts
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
| `/offline`               | The app without a connection. The service worker shows it at the address you opened |

---

## 6. UI / UX Principles

**Visual direction: "Frost" liquid glass** (chosen 2026-12-10 from three directions; mockups: https://claude.ai/artifact/UBKnbMr6SjPJFrCaeDnXLN).

The app has fourteen color themes, seven dark and seven light. Three of the dark ones are the backgrounds of one theme, Twilight (dark frosted glass), and three of the light ones are those of Afterglow (light frosted glass). They share one design: near-neutral cards, one vivid accent, light behind the page, filled accent shapes, and charts that stand out. Dark themes glow on a near-black page; light themes put solid white cards with soft shadows on a page with a strong color of its own. Only the dock blurs what is behind it. The colors live in `src/app/globals.css` and the list of themes in `src/lib/themes.ts`.

| Theme | Saved as | Page | Accent | Light comes from |
|---|---|---|---|---|
| Nightfall (default) | `nightfall` | Near-black | Emerald `#2ee59a` | The top right |
| Golden Hour | `golden-hour` | Warm black | Gold `#ffc53d` | Below, like a low sun |
| Blue Hour | `blue-hour` | Ink navy | Electric blue `#6b9dff` | Above, across the whole width |
| Starlight | `starlight` | True black | White `#f4f4f6` | Almost nowhere |
| Twilight: Moonlight | `moonlight` | Deep blue-black | Lilac `#c6a4ff` | The top left |
| Twilight: Velvet | `velvet` | Very dark plum | Lilac `#c6a4ff` | The top center |
| Twilight: Graphite | `graphite` | Charcoal | Lilac `#c6a4ff` | The top right |
| Clear Sky | `clear-sky` | Pale blue | Deep blue `#124fe0` | A deep blue sky behind the header |
| Silver Lining | `silver-lining` | Brushed silver | Emerald `#2ee59a` on near-black | Across the whole page, like metal |
| Monsoon | `monsoon` | Pale green | Emerald `#3ddcab` with deep green buttons | A deep green rain sky behind the header |
| Daybreak | `daybreak` | Cool white | Ink `#0c0e11` | A night sky that ends in a curved blue horizon |
| Afterglow: Horizon | `afterglow` | Lilac and peach | Lilac `#bf9bf5` with ink buttons | Lilac above, peach at the sides |
| Afterglow: Porcelain | `porcelain` | Periwinkle blue | Lilac `#bf9bf5` with ink buttons | The top left |
| Afterglow: Nectar | `nectar` | Peach | Lilac `#bf9bf5` with ink buttons | The bottom right, like a low sun |

- A theme is more than its accent. Earlier themes shared one base and changed only a soft accent, and the user removed them all on 2026-12-29 because only Nightfall looked good. So each theme has its own page color, cards and direction of light.
- Twilight is the exception: its three backgrounds share one accent and one kind of card on purpose. The cards are smoked glass, half see-through, so the page's light shows in them; they don't blur it. Each background is a single quiet color under one soft light. A first version with violet light at the top and peach at the sides was rejected on 2026-12-31: the user wanted something more elegant and timeless.
- Afterglow is the light counterpart: its three backgrounds share ink buttons, lilac fills and cards of clear white glass. It is the one light theme with see-through cards, and the one the user asked to be soft; the lilac and peach come from a picture they liked. A fourth background, Wisteria (only lilac), was drawn and not picked.
- Light themes are never plain white or light grey, and never pastel or earthy: the user rejected all of those (Afterglow is the exception). Bright colors such as gold and emerald can't be read as text on white, so there they are fills with dark labels, and text uses ink or a deeper shade (`--mark`).
- The dock stays dark in Silver Lining, Monsoon and Daybreak: `data-ink="dock"` gives it a dark theme's colors. Cards are always light in a light theme; a dark net position card in Silver Lining was tried and the user didn't like it.
- Monsoon and Daybreak were added on 2027-01-02, because there were fewer single themes to pick from in light than in dark. They are Nightfall and Starlight in daylight: Monsoon has emerald fills and an olive "owes you", and Daybreak has no accent color at all. Its horizon is one large ellipse (`--sky`, `--arc`, `--orbit`).
- In Clear Sky, Monsoon and Daybreak the strong color scrolls away with the page (`--glow-position`, `--sky` is its height). Text that sits right on it needs the `on-sky` utility, which makes it white. It does nothing in other themes. Page headers already have it (`pageHeader` in `src/lib/ui.ts`). Text that may land on the fade below the sky, such as the second date on Expenses, needs `off-sky`: a pill in the page's color, which can't be seen on the page itself.
- The page and cards stay close to neutral, because a tinted card makes the accent look dull. The page light, buttons, links and charts all use the accent, and greys do the rest.
- The accent never looks like the green for "owes you" or the red for "you owe". Nightfall's accent is emerald, so its "owes you" leans lime; Golden Hour's is gold, so its "you owe" leans pink. Starlight has no accent color at all, so those two stand out most, and it pulls category colors toward grey.
- Themes are named after times of day and skies, never colors. The backgrounds of Twilight and Afterglow are named after what they feel like. Horizon was first called Afterglow like its family, so its saved id is still `afterglow`.
- People choose Light, Dark or Auto first and then see only the themes that fit (chosen by the user on 2026-12-31 out of three working designs; not picked: a day theme and a night theme in two rows, and one large preview with every theme as a dot). Twilight and Afterglow are one card each, and their backgrounds show while that card is selected. Auto follows the device and has a favorite theme for light and one for dark. It is never on by itself: someone new gets Nightfall.
- The choice is saved on the device (`localStorage`): `theme` is the one picked last, `theme-light` and `theme-dark` are the favorites, and `theme-auto` is `on` in Auto. Older versions saved only `theme`, which is still enough. A small script at the start of `<body>` (`APPLY_SAVED_THEME`) applies the choice before the first paint and sets the class `dark` and the browser bar's color. It runs again when the device turns light or dark, or when another tab changes the choice. A saved theme that no longer exists shows Nightfall; in Auto, a favorite that no longer exists becomes the first theme of its tone. First Light (a gold sun over cream) was removed on 2027-01-02, at the user's request.
- To add a theme: give it a block in `globals.css`, an entry in `themes.ts` (`family` only if it is a background of Twilight or Afterglow) and its colors in `public/offline.html`. Themes are picked in Settings; from `md` up the account menu has Light, Dark, Auto and a link to all themes (`theme-picker.tsx`).
- Text aims for at least 4.5:1, even over the brightest light.
- Saved category colors are tinted when drawn (`themed()` in `src/lib/colors.ts`), never rewritten. The category stems on Expenses don't use them: only the lit stem has the accent, and the rest are neutral. `--lit` is the brightest part of a chart; it differs from `--mark` only where the vivid accent can't be a thin line.
- The look comes from effect tokens (`--page-glow`, `--glass-fill`, `--card-sheen`, `--lift`, `--well`, `--card-shadow`, `--chart-glow`). Dialogs, drawers and menus stay solid.
- Nothing has an outline (the user's choice, 2027-01-02, over keeping them or only taking them away). A thing is told from what is behind it by its fill, and in light themes by a soft shadow too. That is why dark cards, rows and the dock are a little lighter than they once were (`--card-sheen`, `--lift`), and what is sunken inside a card is lighter again (`--well`). Menus are a step lighter than cards and cast a shadow (`menu-surface`), and a group of fields inside a card is a `panel`. A choice is shown by a filled tile or pill, today in the month calendar by a dot, and the passbook's rows by space. Lines stay where they mean something: in charts, between the entries in Recent activity, under the chosen tab, and around what has the keyboard's focus.
- `<html>` has the class `dark` only while a dark theme is on (`tone` in `themes.ts`), so `dark:` styles are for dark themes only. `public/offline.html` has its own copy of the colors.

- Each screen leads with one lit element: the lines in the net position card on Home, the lit category stem on Expenses, the balance dial on a contact. `bg-brand-gradient` with `glow-brand` marks the main action, the active page on desktop, the lit day in the week chart, and (without the glow) the newest entry in Recent activity; keep it to those.
- The net position card is led by its number: large, light (weight 500) and neutral, with a small raised ৳ and no ".00". Under it are "Owed to you" and "You owe", which open Ledger on that side, and a line for each person behind the number (`netStems()` in `src/lib/net-stems.ts`): up in green when they owe you, down in red when you owe them, on one scale, the biggest first on each side. Seven fit on the narrowest phone. With more people, the last line on a side is a neutral one for everyone left over ("11 more"), so the lines always add up to the totals, and a side with anyone on it always has a line. Names are cut to the first word. Choosing a line puts that person in place of the total, with the button that settles the balance and a link to their page; a group links to Ledger on that side. The card itself is not a button: an empty spot only lets go. The card keeps its height. In light themes the top left corner also has a trace of the accent (`net-card`, `--net-tint`). This replaced a 14-day line of the net position, and the Top balances card, on 2027-01-02.
- A color with a meaning lights a card, it never fills it: "Owed to you" and "You owe" on Ledger are neutral cards with their green or red in one corner (`tone-card`), behind a neutral amount.
- A contact's page has Share and Call, and Remind when they owe you. Share and Remind write a plain-text message to the contact (`src/lib/contact-message.ts`) and hand it to the device: the share sheet, the clipboard or a text message. The app never sends anything itself, and private notes are left out. The three dots edit or delete the contact.
- On phones a contact's page has the balance dial and the statement as tiles. From `md` up it is a passbook (`passbook.tsx`): one card across the page with the balance, a paid-back hairline and the three ways to add an entry, then a table with a column each for "You gave", "You got" and the balance after. The solid button is the one that settles the balance. Remind, Share and Call are icons in the header.
- The balance dial shows how much of everything given or borrowed has been paid back. A settled contact has a full dial. It fills from empty when the page opens, with the knob, tick marks, percentage and amount moving together.
- Expenses keeps its summary (category stems, calendar, "Paid with") in a side panel that stays in view on desktop, so neither column runs empty. The filters that are on show as chips above the list. The categories are hairlines with a dot that stand up side by side (`CategoryStems`), biggest first, under the month's total as a large number; pointing at one puts its name, amount and share there. Seven fit on the narrowest phone. With more, the last stem is "More": it carries the amount of the small ones, so the stems always add up to the total, and pressing it lists them. The stems replaced a thick glowing ring on 2026-12-31, which the user found out of place; not picked: a line of the month against the last one, and a thinner ring. Rows sit two side by side where the list is 600px or wider. Phones start with the calendar folded.
- Recent activity on Home is a timeline: one line, newest first, with an icon for the kind of entry (the same icons as the add buttons) and a title that reads as a sentence (`ledgerEntryTitle()`). Its amounts are neutral, because red and green mean who owes whom, not which way money moved.
- People on Ledger are cards (`ContactCard`), two to a row on phones and three or four on wider screens, never more columns than people. Each has the balance and, under it, its share of everything on the same side (all you owe, or all owed to you) as a `ShareMeter` hairline in that side's color, so every card is on one scale. Someone who is the whole side gets no line. Biggest balance first, settled last. The cards have no initials, so the line has the only color besides the label.
- People and shops are circles with initials; categories are rounded squares with an icon (initials when a category has none). Beside a chart that should have the only color, a category is a small neutral circle instead (`CategoryBadge` with `quiet`), as in the monthly spending card on Home.
- Shares of a total are hairlines that end in a dot (`ShareMeter`), in the monthly spending card on Home, in "Paid with" on Expenses and on the Ledger cards: the whole line is the total, the colored part is the share, and even the smallest share shows. The card on Home shows the top four categories and puts the rest in one row, "Everything else", with a neutral line. It is never called "Other", because that is a real category.
- Glass is for the **control layer** (menus, sheets, segmented controls, buttons). Lists and numbers sit on calmer `card` surfaces.
- `prefers-reduced-transparency` swaps glass for solid surfaces.
- Font: Inter, tabular numbers for all amounts. Currency: ৳ with South-Asian grouping (৳1,00,000).
- UI is built first on **dummy data** from `src/lib/data/`; screens never import mock data directly, so Supabase can replace it later.
- On phones everything sits 16px from the screen's sides: pages, the dock and what is inside drawers. Cards have 16px inside too, so their titles line up.
- Mobile-first layout with one navigation on every screen: a pill of smoked glass that floats at the bottom (`Dock`, the `dock` utility), 64px tall and 16px from the edge or above the phone's safe area; nothing fades or darkens the page around it. It is the only thing that blurs what is behind it, and its names are never muted, so they read over anything. The add button is solid and in the middle of the four pages. Names are under the icons on phones and beside them from `md` up. On phones it shrinks to its icons while you scroll down and grows back when you scroll up or reach either end (`useCompact`); it never hides, because Add entry is in it. The current page is a quiet tile with only its icon in the accent color, never a glowing fill. On phones a contact's page has its three entry buttons in the same pill instead. Anything at the bottom of a screen leaves room for it with `--dock-clear`. The logo starts each page's header; from `md` up the header ends with the account menu, which has Light, Dark, Auto, a link to all themes and Sign out (`account-menu.tsx`). Phones have both in Settings.
- Charts respond alike: pointing lights up one part, a tap or click keeps it lit, a second tap or Escape lets go. The week chart then links to that day in Expenses (`/expenses?date=YYYY-MM-DD`); the category stems, the month calendar and the "Paid with" rows filter the list on Expenses. The lines in the net position card show nothing on hover but a glow, because what a choice shows has buttons in it. Whatever hover shows, tap and keyboard must show too.
- Color for meaning: **green** for "owes you", **red** for "you owe", neutral for expenses.
- Quick add happens in a shadcn `Dialog` on desktop and a `Drawer` on mobile. The amount comes first and is centered (on desktop under a header row with the title and close button, then the kinds), then categories and people as even tiles (`TilePicker`; swipeable rows on phones), then small fields for payment, date and note. No category is chosen for you, so an entry can't land under the wrong one. Only Save is solid; a chosen tile is quiet with its icon in the accent color.
- A category's icon comes from `src/lib/category-icons.ts`: the key is saved in `expense_categories.icon`, and words in the name suggest one while a new category is typed. Without an icon a category shows its initials. Icons are picked in the category form, in the entry sheet and in Settings.
- Motion is subtle and is all off with `prefers-reduced-motion` (one rule in the base layer of `globals.css`; code that animates checks `MOTION_OK`).
  - The moves are utilities in `globals.css`, all on the `ease-glide` curve: `rise` and `rise-list` for cards and lists, `draw` and `draw-up` for charts, `appear` for what sits on them. Use these before writing a new one.
  - Animate `transform` and `opacity`, never width, height or position. Amounts can be read at once: only the chart around them draws.
  - A selection that moves (dock, segmented control, week chart) uses `useGlide`. Everything you press shrinks a little; that is part of the classes in `src/lib/ui.ts`.
  - GSAP code runs in client components through `useGSAP`.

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
- [ ] App shell (dock, account menu, theme picker)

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
- [x] Motion across the app (CSS and GSAP)
- [ ] Empty states, loading skeletons, error handling
- [ ] Deploy to Vercel

### Phase 5: Installable app (PWA)
- [x] Manifest, icons, shortcuts, install option in Settings
- [x] Offline page and banner, saves sent again on reconnect
- [x] View the last synced figures and add entries offline, with sync (see README, "Installed app and offline")
- [ ] Test on a real Android phone and iPhone

### Later (v1.1+)
- Push reminders for due dates
- Edit and delete while offline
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
