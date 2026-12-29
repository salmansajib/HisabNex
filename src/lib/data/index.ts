/**
 * The app's data layer. Screens call only these functions.
 * Every read and write goes through Supabase as the signed-in user, so row-level
 * security keeps each user to their own rows. Reads use the session cookie: with
 * Cache Components, render them behind a <Suspense> boundary.
 */
import "server-only";

import { format, parseISO, subDays } from "date-fns";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { SESSION_ENDED } from "@/lib/auth/paths";
import { touchSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { EntryInput, EntryTarget } from "@/lib/validations/entry";

type Tables = Database["public"]["Tables"];
export type Contact = Tables["contacts"]["Row"];
export type LedgerEntry = Tables["ledger_entries"]["Row"];
export type ExpenseCategory = Tables["expense_categories"]["Row"];
export type Expense = Tables["expenses"]["Row"];

export type ExpenseWithCategory = Expense & {
  category: ExpenseCategory | null;
  /** The shop, when this was bought on credit. */
  creditFrom: Contact | null;
};

/**
 * A ledger entry plus what it means:
 * - `purchase`: for a credit purchase, the expense it was bought as;
 * - `balanceBefore`: the contact's balance just before it, which tells a loan
 *   ("You lent") apart from a repayment ("You paid back"). See `ledgerEntryLabel`.
 */
export type LedgerEntryView = LedgerEntry & { purchase: ExpenseWithCategory | null; balanceBefore: number };

export type ContactWithBalance = Contact & {
  /** Positive: they owe you ("Owes you"). Negative: you owe them ("You owe"). */
  balance: number;
  lastEntry: LedgerEntryView | null;
  entryCount: number;
  /** Credit purchases from this contact; deleting the contact removes them from Expenses too. */
  purchaseCount: number;
};

export type StatementRow = LedgerEntryView & { runningBalance: number };

export type CategoryTotal = { category: ExpenseCategory; total: number; share: number };

export type ActivityItem =
  | { kind: "ledger"; date: string; entry: LedgerEntryView; contact: Contact }
  | { kind: "expense"; date: string; expense: ExpenseWithCategory };

/** The user's calendar day, in Bangladesh time (the app works in BDT). */
export async function getToday() {
  await io();
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
}

/** The time of day in Bangladesh as a fractional hour, e.g. 13.5 for 1:30 pm. */
export async function getCurrentHour() {
  await io();
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  const [hour, minute] = time.split(":").map(Number);
  return hour + minute / 60;
}

// ── Loading ──────────────────────────────────────────────────────────────────

type Snapshot = {
  contacts: Contact[];
  ledgerEntries: LedgerEntry[];
  expenses: Expense[];
  categories: ExpenseCategory[];
};

type Client = Awaited<ReturnType<typeof createClient>>;
const PAGE = 1000; // Supabase returns at most 1000 rows per request by default.

/** Every row of a table the user can see, a page at a time. */
async function all<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** numeric(14,2) columns can arrive as strings; the app works in numbers. */
const num = <T extends { amount: number }>(r: T): T => ({ ...r, amount: Number(r.amount) });

/**
 * All of the signed-in user's rows, loaded once per request and shared by every
 * getter below. A personal ledger is small, so the screens' sums and joins stay
 * in TypeScript rather than in SQL.
 */
const load = cache(async (): Promise<Snapshot & { supabase: Client }> => {
  // Request-time only: the session check compares the token's expiry with the clock.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const [live, contacts, ledgerEntries, expenses, categories] = await Promise.all([
    // Past its limits or signed out elsewhere, the queries below come back empty.
    touchSession(supabase),
    all<Contact>((a, b) => supabase.from("contacts").select("*").order("created_at").order("id").range(a, b)),
    all<LedgerEntry>((a, b) => supabase.from("ledger_entries").select("*").order("created_at").order("id").range(a, b)),
    all<Expense>((a, b) => supabase.from("expenses").select("*").order("created_at").order("id").range(a, b)),
    all<ExpenseCategory>((a, b) => supabase.from("expense_categories").select("*").order("created_at").order("name").order("id").range(a, b)),
  ]);
  if (!live) redirect(SESSION_ENDED);
  // The default categories share one created_at, so they come back A–Z; keep "Other" last.
  categories.sort((x, y) => Number(isFallback(x)) - Number(isFallback(y)));
  return {
    supabase,
    contacts,
    ledgerEntries: ledgerEntries.map(num),
    expenses: expenses.map(num),
    categories,
  };
});

const signed = (e: LedgerEntry) => (e.type === "gave" ? e.amount : -e.amount);

const withCategory = (s: Snapshot) => (e: Expense): ExpenseWithCategory => {
  const entry = e.ledger_entry_id ? s.ledgerEntries.find((l) => l.id === e.ledger_entry_id) : undefined;
  return {
    ...e,
    category: s.categories.find((c) => c.id === e.category_id) ?? null,
    creditFrom: (entry && s.contacts.find((c) => c.id === entry.contact_id)) ?? null,
  };
};

// Timestamps are compared as times, not text: "12:00:00Z" and "12:00:00.001Z" sort wrong as strings.
const added = (a: { created_at: string }, b: { created_at: string }) => Date.parse(a.created_at) - Date.parse(b.created_at);

// Same day: the one added first comes first.
const chronological = (a: LedgerEntry, b: LedgerEntry) =>
  a.entry_date.localeCompare(b.entry_date) || added(a, b) || a.id.localeCompare(b.id);

const withPurchase = (s: Snapshot) => (e: LedgerEntry): LedgerEntryView => {
  const bought = s.expenses.find((x) => x.ledger_entry_id === e.id);
  const balanceBefore = s.ledgerEntries
    .filter((x) => x.contact_id === e.contact_id && chronological(x, e) < 0)
    .reduce((sum, x) => sum + signed(x), 0);
  return { ...e, purchase: bought ? withCategory(s)(bought) : null, balanceBefore };
};
type Sortable = { date: string; created_at: string; id: string };
const byDateDesc = (a: Sortable, b: Sortable) =>
  b.date.localeCompare(a.date) || added(b, a) || b.id.localeCompare(a.id);

// ── Reads ────────────────────────────────────────────────────────────────────

export async function getContactsWithBalances(): Promise<ContactWithBalance[]> {
  const s = await load();
  return s.contacts
    .filter((c) => !c.archived)
    .map((c) => {
      const entries = s.ledgerEntries
        .filter((e) => e.contact_id === c.id)
        .sort(chronological)
        .map(withPurchase(s));
      return {
        ...c,
        balance: entries.reduce((sum, e) => sum + signed(e), 0),
        lastEntry: entries.at(-1) ?? null,
        entryCount: entries.length,
        purchaseCount: entries.filter((e) => e.purchase).length,
      };
    })
    // Most recent activity first; contacts with no entries yet, newest first.
    .sort(
      (a, b) =>
        (b.lastEntry?.entry_date ?? "").localeCompare(a.lastEntry?.entry_date ?? "") || added(b, a),
    );
}

/** Each contact's balance at the end of each of the last `days` days, today last. */
async function getDailyBalances(days: number): Promise<Record<string, number[]>> {
  const [s, today] = await Promise.all([load(), getToday()]);
  const dates = Array.from({ length: days }, (_, i) => format(subDays(parseISO(today), days - 1 - i), "yyyy-MM-dd"));
  return Object.fromEntries(
    s.contacts.map((c) => {
      const entries = s.ledgerEntries.filter((e) => e.contact_id === c.id);
      const balanceOn = (date: string) => entries.reduce((sum, e) => (e.entry_date <= date ? sum + signed(e) : sum), 0);
      // To the paisa, so a rounding error in the sum can't show up as a balance.
      return [c.id, dates.map((date) => Math.round(balanceOn(date) * 100) / 100)];
    }),
  );
}

export async function getLedgerTotals() {
  const list = await getContactsWithBalances();
  const receivable = list.filter((c) => c.balance > 0);
  const payable = list.filter((c) => c.balance < 0);
  return {
    receivable: receivable.reduce((s, c) => s + c.balance, 0),
    receivableCount: receivable.length,
    payable: -payable.reduce((s, c) => s + c.balance, 0),
    payableCount: payable.length,
  };
}

export type NetDay = { /** "YYYY-MM-DD" */ date: string; net: number };

/**
 * What everyone owes you minus what you owe, at the end of each of the last `days` days, today last.
 * Today is the current total, so it always matches `getLedgerTotals`, even with entries dated ahead.
 */
export async function getNetHistory(days: number): Promise<NetDay[]> {
  const [daily, contacts, today] = await Promise.all([getDailyBalances(days), getContactsWithBalances(), getToday()]);
  const paisa = (n: number) => Math.round(n * 100) / 100;
  return Array.from({ length: days }, (_, i) => ({
    date: format(subDays(parseISO(today), days - 1 - i), "yyyy-MM-dd"),
    net: paisa(contacts.reduce((sum, c) => sum + (i === days - 1 ? c.balance : daily[c.id][i]), 0)),
  }));
}

export async function getContact(id: string) {
  const list = await getContactsWithBalances();
  return list.find((c) => c.id === id) ?? null;
}

/** Newest first, each row carrying the balance right after it. */
export async function getStatement(contactId: string): Promise<StatementRow[]> {
  const s = await load();
  let running = 0;
  return s.ledgerEntries
    .filter((e) => e.contact_id === contactId)
    .sort(chronological)
    .map((e) => ({ ...withPurchase(s)(e), runningBalance: (running += signed(e)) }))
    .reverse();
}

export async function getCategories() {
  return (await load()).categories;
}

/**
 * All expenses, newest first, including credit purchases (they count as spending
 * on the day bought). The Expenses screen filters by month on the client.
 */
export async function getExpenses(): Promise<ExpenseWithCategory[]> {
  const s = await load();
  return s.expenses
    .map(withCategory(s))
    .sort((a, b) => byDateDesc({ ...a, date: a.expense_date }, { ...b, date: b.expense_date }));
}

/** month: "2026-12" */
export async function getCategoryTotals(month: string): Promise<CategoryTotal[]> {
  const s = await load();
  const inMonth = s.expenses.filter((e) => e.expense_date.startsWith(month));
  const total = inMonth.reduce((sum, e) => sum + e.amount, 0);
  return s.categories
    .map((category) => {
      const sum = inMonth.filter((e) => e.category_id === category.id).reduce((t, e) => t + e.amount, 0);
      return { category, total: sum, share: total ? sum / total : 0 };
    })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
}

export async function getRecentActivity(limit = 6): Promise<ActivityItem[]> {
  const s = await load();
  const ledger: ActivityItem[] = s.ledgerEntries.flatMap((entry) => {
    const contact = s.contacts.find((c) => c.id === entry.contact_id);
    return contact ? [{ kind: "ledger" as const, date: entry.entry_date, entry: withPurchase(s)(entry), contact }] : [];
  });
  // A credit purchase already shows as its ledger entry, so skip its expense twin.
  const spend: ActivityItem[] = s.expenses.filter((e) => !e.ledger_entry_id).map((e) => ({
    kind: "expense",
    date: e.expense_date,
    expense: withCategory(s)(e),
  }));
  const row = (a: ActivityItem) => (a.kind === "ledger" ? a.entry : a.expense);
  return [...ledger, ...spend]
    .sort((a, b) => byDateDesc({ ...row(a), date: a.date }, { ...row(b), date: b.date }))
    .slice(0, limit);
}

// ── Writes ───────────────────────────────────────────────────────────────────

type Failure = { ok: false; error: string };
type Result = { ok: true } | Failure;

/** Turns a Supabase error into something a person can act on. Details go to the server log. */
function failed(error: { code?: string; message: string }, what: string): Failure {
  console.error(`[data] ${what}:`, error.code, error.message);
  if (error.code === "23505") return { ok: false, error: "You already have one with that name" };
  return { ok: false, error: `Couldn’t ${what}. Check your connection and try again.` };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const orNull = (v?: string) => (v ? v : null);

/**
 * Adds a shop or person. Names must be unique among active contacts, so the
 * pickers never show two chips with the same name.
 */
export async function createContact(input: {
  name: string;
  phone?: string;
  note?: string;
}): Promise<{ ok: true; contact: Contact } | Failure> {
  const { supabase, contacts } = await load();
  const name = input.name.trim();
  const taken = contacts.find((c) => !c.archived && sameName(c.name, name));
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const { data, error } = await supabase
    .from("contacts")
    .insert({ name, phone: orNull(input.phone), note: orNull(input.note) })
    .select()
    .single();
  if (error) return failed(error, "add the contact");
  return { ok: true, contact: data };
}

/** Edits a contact's name, phone or note. Same unique-name rule as `createContact`. */
export async function updateContact(
  id: string,
  input: { name: string; phone?: string; note?: string },
): Promise<{ ok: true; contact: Contact } | Failure> {
  const { supabase, contacts } = await load();
  if (!contacts.some((c) => c.id === id)) return { ok: false, error: "That contact no longer exists" };

  const name = input.name.trim();
  const taken = contacts.find((c) => c.id !== id && !c.archived && sameName(c.name, name));
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const { data, error } = await supabase
    .from("contacts")
    .update({ name, phone: orNull(input.phone), note: orNull(input.note) })
    .eq("id", id)
    .select()
    .single();
  if (error) return failed(error, "save the contact");
  return { ok: true, contact: data };
}

/**
 * Deletes a contact. The database's `on delete cascade` removes its ledger
 * entries and, through them, the credit purchases linked to them.
 */
export async function deleteContact(id: string): Promise<{ ok: true; name: string } | Failure> {
  const { supabase } = await load();
  const { data, error } = await supabase.from("contacts").delete().eq("id", id).select("name");
  if (error) return failed(error, "delete the contact");
  if (!data.length) return { ok: false, error: "That contact no longer exists" };
  return { ok: true, name: data[0].name };
}

/** Adds a category. Names are unique per user, ignoring case. */
export async function createCategory(input: {
  name: string;
  color: string;
  icon: string | null;
}): Promise<{ ok: true; category: ExpenseCategory } | Failure> {
  const { supabase, categories } = await load();
  const name = input.name.trim();
  const taken = categories.find((c) => sameName(c.name, name));
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const { data, error } = await supabase
    .from("expense_categories")
    .insert({ name, color: input.color, icon: input.icon })
    .select()
    .single();
  if (error) return failed(error, "add the category");
  return { ok: true, category: data };
}

/** "Other" is the fallback: deleted categories' expenses move there, so it can't be deleted itself. */
export const FALLBACK_CATEGORY = "Other";
const isFallback = (c: { name: string }) => sameName(c.name, FALLBACK_CATEGORY);

/** Changes a category's name, color or icon. "Other" keeps its name. */
export async function updateCategory(
  id: string,
  input: { name: string; color: string; icon: string | null },
): Promise<{ ok: true; category: ExpenseCategory } | Failure> {
  const { supabase, categories } = await load();
  const category = categories.find((c) => c.id === id);
  if (!category) return { ok: false, error: "That category no longer exists" };

  const name = input.name.trim();
  if (isFallback(category) && !isFallback({ name })) return { ok: false, error: `“${FALLBACK_CATEGORY}” can’t be renamed` };
  const taken = categories.find((c) => c.id !== id && sameName(c.name, name));
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const { data, error } = await supabase
    .from("expense_categories")
    .update({ name, color: input.color, icon: input.icon })
    .eq("id", id)
    .select()
    .single();
  if (error) return failed(error, "save the category");
  return { ok: true, category: data };
}

/**
 * Deletes a category and moves its expenses to "Other" first, so monthly totals
 * and the category breakdown still add up (the foreign key alone would only set
 * `category_id` to null).
 */
export async function deleteCategory(id: string): Promise<{ ok: true; name: string; moved: number } | Failure> {
  const { supabase, categories } = await load();
  const category = categories.find((c) => c.id === id);
  if (!category) return { ok: false, error: "That category no longer exists" };
  if (isFallback(category)) return { ok: false, error: `“${FALLBACK_CATEGORY}” can’t be deleted` };

  const other = categories.find(isFallback);
  const { data: moved, error: moveError } = await supabase
    .from("expenses")
    .update({ category_id: other?.id ?? null })
    .eq("category_id", id)
    .select("id");
  if (moveError) return failed(moveError, "move the category’s expenses");

  const { error } = await supabase.from("expense_categories").delete().eq("id", id);
  if (error) return failed(error, "delete the category");
  return { ok: true, name: category.name, moved: moved.length };
}

// ── Entries: expenses, gave/got, and credit purchases ─────────────────────────

function check(s: Snapshot, input: EntryInput): string | null {
  if ("contactId" in input && !s.contacts.some((c) => c.id === input.contactId && !c.archived)) {
    return "That person no longer exists";
  }
  if ("categoryId" in input && !s.categories.some((c) => c.id === input.categoryId)) {
    return "That category no longer exists";
  }
  return null;
}

/**
 * Adds or edits an entry. The kind can't change on edit.
 * `id` is the expense id for "expense", and the ledger entry id for "gave",
 * "got" and "credit" (a credit purchase is its ledger entry plus the linked
 * expense; a new one is written in one go by the `add_credit_purchase` function).
 *
 * New entries are upserts on the id the form picked: when a save is sent again because
 * its reply was lost, it lands on the same row instead of adding the money twice.
 */
export async function saveEntry(input: EntryInput, { mode, id }: EntryTarget): Promise<Result> {
  const s = await load();
  const { supabase } = s;
  const invalid = check(s, input);
  if (invalid) return { ok: false, error: invalid };
  const note = orNull(input.note);

  if (input.kind === "expense") {
    const fields = {
      amount: input.amount,
      category_id: input.categoryId,
      payment_method: input.paymentMethod,
      expense_date: input.date,
      note,
    };
    if (mode === "new") {
      const { error } = await supabase.from("expenses").upsert({ id, ...fields });
      return error ? failed(error, "save the expense") : { ok: true };
    }
    const { data, error } = await supabase
      .from("expenses")
      .update(fields)
      .eq("id", id)
      .is("ledger_entry_id", null)
      .select("id");
    if (error) return failed(error, "save the expense");
    return data.length ? { ok: true } : { ok: false, error: "That expense no longer exists" };
  }

  if (input.kind === "credit" && mode === "new") {
    const { error } = await supabase.rpc("add_credit_purchase", {
      p_contact_id: input.contactId,
      p_category_id: input.categoryId,
      p_amount: input.amount,
      p_date: input.date,
      p_note: note,
      p_entry_id: id,
    });
    return error ? failed(error, "save the purchase") : { ok: true };
  }

  // A credit purchase's ledger side is a 'got' entry: you owe the shop.
  const type = input.kind === "gave" ? "gave" : "got";
  const fields = { contact_id: input.contactId, type, amount: input.amount, entry_date: input.date, note } as const;
  if (mode === "new") {
    const { error } = await supabase.from("ledger_entries").upsert({ id, ...fields });
    return error ? failed(error, "save the entry") : { ok: true };
  }

  const linked = s.expenses.find((x) => x.ledger_entry_id === id);
  if (!s.ledgerEntries.some((e) => e.id === id) || Boolean(linked) !== (input.kind === "credit")) {
    return { ok: false, error: "That entry no longer exists" };
  }
  const { error } = await supabase.from("ledger_entries").update(fields).eq("id", id);
  if (error) return failed(error, "save the entry");

  if (input.kind === "credit" && linked) {
    const { error: purchaseError } = await supabase
      .from("expenses")
      .update({ amount: input.amount, category_id: input.categoryId, expense_date: input.date, note })
      .eq("id", linked.id);
    if (purchaseError) return failed(purchaseError, "save the purchase");
  }
  return { ok: true };
}

/**
 * Deletes an expense or a ledger entry. A credit purchase goes as a pair from
 * either side: deleting its ledger entry cascades to its expense.
 */
export async function deleteEntry(target: { table: "expense" | "ledger"; id: string }): Promise<Result> {
  const s = await load();
  const ledgerId =
    target.table === "ledger" ? target.id : (s.expenses.find((x) => x.id === target.id)?.ledger_entry_id ?? null);

  const { data, error } = ledgerId
    ? await s.supabase.from("ledger_entries").delete().eq("id", ledgerId).select("id")
    : await s.supabase.from("expenses").delete().eq("id", target.id).select("id");
  if (error) return failed(error, "delete the entry");
  return data.length ? { ok: true } : { ok: false, error: "That entry no longer exists" };
}
