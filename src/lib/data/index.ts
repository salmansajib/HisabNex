/**
 * The app's data layer. Screens call only these functions.
 * Every read and write goes through Supabase as the signed-in user, so row-level
 * security keeps each user to their own rows. Reads use the session cookie: with
 * Cache Components, render them behind a <Suspense> boundary.
 */
import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { SESSION_ENDED } from "@/lib/auth/paths";
import { touchSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { EntryInput, EntryTarget } from "@/lib/validations/entry";
import { hourInDhaka, todayInDhaka, type Contact, type Expense, type ExpenseCategory, type LedgerEntry, type Snapshot } from "./derive";

export type * from "./derive";

/** The user's calendar day. Request-time only, because it reads the clock. */
export async function getToday() {
  await io();
  return todayInDhaka();
}

/** The time of day as a fractional hour, e.g. 13.5 for 1:30 pm. */
export async function getCurrentHour() {
  await io();
  return hourInDhaka();
}

// ── Loading ──────────────────────────────────────────────────────────────────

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
 * function below. A personal ledger is small, so the screens' sums and joins stay
 * in TypeScript rather than in SQL.
 */
const read = cache(async (): Promise<(Snapshot & { supabase: Client; userId: string }) | { ended: string }> => {
  // Request-time only: the session check compares the token's expiry with the clock.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { ended: "/login" };

  const [live, contacts, ledgerEntries, expenses, categories] = await Promise.all([
    // Past its limits or signed out elsewhere, the queries below come back empty.
    touchSession(supabase),
    all<Contact>((a, b) => supabase.from("contacts").select("*").order("created_at").order("id").range(a, b)),
    all<LedgerEntry>((a, b) => supabase.from("ledger_entries").select("*").order("created_at").order("id").range(a, b)),
    all<Expense>((a, b) => supabase.from("expenses").select("*").order("created_at").order("id").range(a, b)),
    all<ExpenseCategory>((a, b) => supabase.from("expense_categories").select("*").order("created_at").order("name").order("id").range(a, b)),
  ]);
  if (!live) return { ended: SESSION_ENDED };
  // The default categories share one created_at, so they come back A–Z; keep "Other" last.
  categories.sort((x, y) => Number(isFallback(x)) - Number(isFallback(y)));
  return {
    supabase,
    userId: data.claims.sub,
    contacts,
    ledgerEntries: ledgerEntries.map(num),
    expenses: expenses.map(num),
    categories,
  };
});

/** The same for pages and Server Actions: without a live session it opens the sign-in page. */
async function load() {
  const rows = await read();
  if ("ended" in rows) redirect(rows.ended);
  return rows;
}

/** The same for Route Handlers: null without a live session. */
export async function readSnapshot(): Promise<{ userId: string; supabase: Client; snapshot: Snapshot } | null> {
  const rows = await read();
  if ("ended" in rows) return null;
  const { userId, supabase, contacts, ledgerEntries, expenses, categories } = rows;
  return { userId, supabase, snapshot: { contacts, ledgerEntries, expenses, categories } };
}

/** All of the user's rows. Screens work out what they show with the functions in `derive.ts`. */
export async function getSnapshot(): Promise<Snapshot> {
  const { contacts, ledgerEntries, expenses, categories } = await load();
  return { contacts, ledgerEntries, expenses, categories };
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
