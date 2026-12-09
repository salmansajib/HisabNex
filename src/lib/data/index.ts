/**
 * The app's data layer. Screens call only these functions.
 * Today they read dummy data; later each body becomes a Supabase query
 * (e.g. `contact_balances` view, `ledger_entries`, `expenses`) with the same return shape.
 */
import "server-only";

import type { EntryInput } from "@/lib/validations/entry";

import {
  categories,
  contacts,
  expenses,
  ledgerEntries,
  MOCK_TODAY,
  type Contact,
  type Expense,
  type ExpenseCategory,
  type LedgerEntry,
} from "./mock";

export type { Contact, Expense, ExpenseCategory, LedgerEntry };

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

export async function getToday() {
  return MOCK_TODAY;
}

const signed = (e: LedgerEntry) => (e.type === "gave" ? e.amount : -e.amount);

const withCategory = (e: Expense): ExpenseWithCategory => {
  const entry = e.ledger_entry_id ? ledgerEntries.find((l) => l.id === e.ledger_entry_id) : undefined;
  return {
    ...e,
    category: categories.find((c) => c.id === e.category_id) ?? null,
    creditFrom: (entry && contacts.find((c) => c.id === entry.contact_id)) ?? null,
  };
};

// Timestamps are compared as times, not text: "12:00:00Z" and "12:00:00.001Z" sort wrong as strings.
const added = (a: { created_at: string }, b: { created_at: string }) => Date.parse(a.created_at) - Date.parse(b.created_at);

// Same day: the one added first comes first.
const chronological = (a: LedgerEntry, b: LedgerEntry) =>
  a.entry_date.localeCompare(b.entry_date) || added(a, b) || a.id.localeCompare(b.id);

const withPurchase = (e: LedgerEntry): LedgerEntryView => {
  const bought = expenses.find((x) => x.ledger_entry_id === e.id);
  const balanceBefore = ledgerEntries
    .filter((x) => x.contact_id === e.contact_id && chronological(x, e) < 0)
    .reduce((sum, x) => sum + signed(x), 0);
  return { ...e, purchase: bought ? withCategory(bought) : null, balanceBefore };
};
type Sortable = { date: string; created_at: string; id: string };
const byDateDesc = (a: Sortable, b: Sortable) =>
  b.date.localeCompare(a.date) || added(b, a) || b.id.localeCompare(a.id);

export async function getContactsWithBalances(): Promise<ContactWithBalance[]> {
  return contacts
    .filter((c) => !c.archived)
    .map((c) => {
      const entries = ledgerEntries
        .filter((e) => e.contact_id === c.id)
        .sort(chronological)
        .map(withPurchase);
      return {
        ...c,
        balance: entries.reduce((sum, e) => sum + signed(e), 0),
        lastEntry: entries.at(-1) ?? null,
        entryCount: entries.length,
        purchaseCount: entries.filter((e) => e.purchase).length,
      };
    })
    .sort((a, b) => (b.lastEntry?.entry_date ?? "").localeCompare(a.lastEntry?.entry_date ?? ""));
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

export async function getContactIds() {
  return contacts.map((c) => c.id);
}

export async function getContact(id: string) {
  const list = await getContactsWithBalances();
  return list.find((c) => c.id === id) ?? null;
}

/** Newest first, each row carrying the balance right after it. */
export async function getStatement(contactId: string): Promise<StatementRow[]> {
  let running = 0;
  return ledgerEntries
    .filter((e) => e.contact_id === contactId)
    .sort(chronological)
    .map((e) => ({ ...withPurchase(e), runningBalance: (running += signed(e)) }))
    .reverse();
}

/**
 * Adds a shop or person. Names must be unique among active contacts, so the
 * pickers never show two chips with the same name.
 * Demo mode: kept in memory until the server restarts.
 */
export async function createContact(input: {
  name: string;
  phone?: string;
  note?: string;
}): Promise<{ ok: true; contact: Contact } | { ok: false; error: string }> {
  const name = input.name.trim();
  const taken = contacts.find((c) => !c.archived && c.name.toLowerCase() === name.toLowerCase());
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const contact: Contact = {
    id: crypto.randomUUID(),
    user_id: contacts[0]?.user_id ?? "",
    name,
    phone: input.phone ?? null,
    note: input.note ?? null,
    archived: false,
    created_at: new Date().toISOString(),
  };
  contacts.push(contact);
  return { ok: true, contact };
}

/** Edits a contact's name, phone or note. Same unique-name rule as `createContact`. */
export async function updateContact(
  id: string,
  input: { name: string; phone?: string; note?: string },
): Promise<{ ok: true; contact: Contact } | { ok: false; error: string }> {
  const contact = contacts.find((c) => c.id === id);
  if (!contact) return { ok: false, error: "That contact no longer exists" };

  const name = input.name.trim();
  const taken = contacts.find((c) => c.id !== id && !c.archived && c.name.toLowerCase() === name.toLowerCase());
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  Object.assign(contact, { name, phone: input.phone ?? null, note: input.note ?? null });
  return { ok: true, contact };
}

/**
 * Deletes a contact with all its ledger entries and the credit purchases linked
 * to them, as the table's `on delete cascade` will. Demo mode: in memory only.
 */
export async function deleteContact(id: string): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const index = contacts.findIndex((c) => c.id === id);
  if (index === -1) return { ok: false, error: "That contact no longer exists" };

  const entryIds = new Set(ledgerEntries.filter((e) => e.contact_id === id).map((e) => e.id));
  const keep = <T,>(list: T[], ok: (x: T) => boolean) => list.splice(0, list.length, ...list.filter(ok));
  keep(expenses, (x) => !x.ledger_entry_id || !entryIds.has(x.ledger_entry_id));
  keep(ledgerEntries, (e) => !entryIds.has(e.id));
  const [removed] = contacts.splice(index, 1);
  return { ok: true, name: removed.name };
}

export async function getCategories() {
  return categories;
}

/**
 * Adds a category. Names are unique per user (case-insensitive here; the table's
 * `unique (user_id, name)` will enforce it once this is a Supabase insert).
 * Demo mode: kept in memory until the server restarts.
 */
export async function createCategory(input: {
  name: string;
  color: string;
}): Promise<{ ok: true; category: ExpenseCategory } | { ok: false; error: string }> {
  const name = input.name.trim();
  const taken = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  const category: ExpenseCategory = {
    id: crypto.randomUUID(),
    user_id: categories[0]?.user_id ?? "",
    name,
    color: input.color,
    icon: null,
    created_at: new Date().toISOString(),
  };
  // Keep "Other" last.
  const other = categories.findIndex((c) => c.id === "other");
  categories.splice(other === -1 ? categories.length : other, 0, category);
  return { ok: true, category };
}

/** "Other" is the fallback: deleted categories' expenses move there, so it can't be deleted itself. */
export const FALLBACK_CATEGORY = "Other";
const isFallback = (c: { name: string }) => c.name.toLowerCase() === FALLBACK_CATEGORY.toLowerCase();

/** Renames or recolors a category. "Other" keeps its name. */
export async function updateCategory(
  id: string,
  input: { name: string; color: string },
): Promise<{ ok: true; category: ExpenseCategory } | { ok: false; error: string }> {
  const category = categories.find((c) => c.id === id);
  if (!category) return { ok: false, error: "That category no longer exists" };

  const name = input.name.trim();
  if (isFallback(category) && !isFallback({ name })) return { ok: false, error: `“${FALLBACK_CATEGORY}” can’t be renamed` };
  const taken = categories.find((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase());
  if (taken) return { ok: false, error: `You already have “${taken.name}”` };

  Object.assign(category, { name, color: input.color });
  return { ok: true, category };
}

/**
 * Deletes a category and moves its expenses to "Other", so monthly totals and
 * the category breakdown still add up. With Supabase this is one RPC that
 * reassigns, then deletes (the FK alone would only set `category_id` to null).
 */
export async function deleteCategory(
  id: string,
): Promise<{ ok: true; name: string; moved: number } | { ok: false; error: string }> {
  const index = categories.findIndex((c) => c.id === id);
  if (index === -1) return { ok: false, error: "That category no longer exists" };
  if (isFallback(categories[index])) return { ok: false, error: `“${FALLBACK_CATEGORY}” can’t be deleted` };

  const other = categories.find(isFallback);
  let moved = 0;
  for (const e of expenses) {
    if (e.category_id === id) {
      e.category_id = other?.id ?? null;
      moved++;
    }
  }
  const [removed] = categories.splice(index, 1);
  return { ok: true, name: removed.name, moved };
}

/**
 * All expenses, newest first, including credit purchases (they count as spending
 * on the day bought). The Expenses screen filters by month on the client.
 */
export async function getExpenses(): Promise<ExpenseWithCategory[]> {
  return expenses
    .map(withCategory)
    .sort((a, b) => byDateDesc({ ...a, date: a.expense_date }, { ...b, date: b.expense_date }));
}

/** month: "2026-12" */
export async function getCategoryTotals(month: string): Promise<CategoryTotal[]> {
  const inMonth = expenses.filter((e) => e.expense_date.startsWith(month));
  const total = inMonth.reduce((s, e) => s + e.amount, 0);
  return categories
    .map((category) => {
      const sum = inMonth.filter((e) => e.category_id === category.id).reduce((s, e) => s + e.amount, 0);
      return { category, total: sum, share: total ? sum / total : 0 };
    })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
}

export async function getRecentActivity(limit = 6): Promise<ActivityItem[]> {
  const ledger: ActivityItem[] = ledgerEntries.map((entry) => ({
    kind: "ledger",
    date: entry.entry_date,
    entry: withPurchase(entry),
    contact: contacts.find((c) => c.id === entry.contact_id)!,
  }));
  // A credit purchase already shows as its ledger entry, so skip its expense twin.
  const spend: ActivityItem[] = expenses.filter((e) => !e.ledger_entry_id).map((e) => ({
    kind: "expense",
    date: e.expense_date,
    expense: withCategory(e),
  }));
  const row = (a: ActivityItem) => (a.kind === "ledger" ? a.entry : a.expense);
  return [...ledger, ...spend]
    .sort((a, b) => byDateDesc({ ...row(a), date: a.date }, { ...row(b), date: b.date }))
    .slice(0, limit);
}

// ── Entries: expenses, gave/got, and credit purchases ─────────────────────────

type Result = { ok: true } | { ok: false; error: string };
/**
 * created_at for a new row: now, but never before an existing row, so a new
 * entry always sorts as the latest of its day (the demo rows have made-up times).
 */
const now = () => {
  const latest = Math.max(0, ...[...ledgerEntries, ...expenses].map((r) => Date.parse(r.created_at)));
  const t = Math.max(Date.now(), latest + 1);
  return new Date(t).toISOString();
};
const noteOf = (note?: string) => (note ? note : null);

function check(input: EntryInput): string | null {
  if ("contactId" in input && !contacts.some((c) => c.id === input.contactId && !c.archived)) {
    return "That person no longer exists";
  }
  if ("categoryId" in input && !categories.some((c) => c.id === input.categoryId)) {
    return "That category no longer exists";
  }
  return null;
}

/**
 * Adds an entry, or edits one when `id` is given. The kind can't change on edit.
 * `id` is the expense id for "expense", and the ledger entry id for "gave",
 * "got" and "credit" (a credit purchase is its ledger entry plus the linked
 * expense, and both are updated together, as `add_credit_purchase` writes them).
 * Demo mode: kept in memory until the server restarts.
 */
export async function saveEntry(input: EntryInput, id?: string): Promise<Result> {
  const invalid = check(input);
  if (invalid) return { ok: false, error: invalid };
  const user = contacts[0]?.user_id ?? "";
  const note = noteOf(input.note);

  if (input.kind === "expense") {
    const fields = {
      amount: input.amount,
      category_id: input.categoryId,
      payment_method: input.paymentMethod,
      expense_date: input.date,
      note,
    };
    if (!id) {
      expenses.push({ id: crypto.randomUUID(), user_id: user, ledger_entry_id: null, created_at: now(), ...fields });
      return { ok: true };
    }
    const expense = expenses.find((x) => x.id === id);
    if (!expense || expense.ledger_entry_id) return { ok: false, error: "That expense no longer exists" };
    Object.assign(expense, fields);
    return { ok: true };
  }

  const type = input.kind === "gave" ? "gave" : "got";
  const fields = { contact_id: input.contactId, type, amount: input.amount, entry_date: input.date, note } as const;
  let entry: LedgerEntry | undefined;
  if (!id) {
    entry = { id: crypto.randomUUID(), user_id: user, due_date: null, created_at: now(), ...fields };
    ledgerEntries.push(entry);
  } else {
    entry = ledgerEntries.find((e) => e.id === id);
    const linked = expenses.some((x) => x.ledger_entry_id === id);
    if (!entry || linked !== (input.kind === "credit")) return { ok: false, error: "That entry no longer exists" };
    Object.assign(entry, fields);
  }

  if (input.kind === "credit") {
    const purchase = {
      amount: input.amount,
      category_id: input.categoryId,
      expense_date: input.date,
      note,
    };
    const existing = expenses.find((x) => x.ledger_entry_id === entry.id);
    if (existing) Object.assign(existing, purchase);
    else {
      expenses.push({
        id: crypto.randomUUID(),
        user_id: user,
        payment_method: "credit",
        ledger_entry_id: entry.id,
        created_at: entry.created_at,
        ...purchase,
      });
    }
  }
  return { ok: true };
}

/**
 * Deletes an expense or a ledger entry. A credit purchase goes as a pair from
 * either side: its ledger entry and its expense.
 */
export async function deleteEntry(target: { table: "expense" | "ledger"; id: string }): Promise<Result> {
  const ledgerId =
    target.table === "ledger" ? target.id : (expenses.find((x) => x.id === target.id)?.ledger_entry_id ?? null);

  const before = expenses.length + ledgerEntries.length;
  const keep = <T,>(list: T[], ok: (x: T) => boolean) => list.splice(0, list.length, ...list.filter(ok));
  if (ledgerId) {
    keep(ledgerEntries, (e) => e.id !== ledgerId);
    keep(expenses, (x) => x.ledger_entry_id !== ledgerId);
  } else {
    keep(expenses, (x) => x.id !== target.id);
  }
  if (expenses.length + ledgerEntries.length === before) return { ok: false, error: "That entry no longer exists" };
  return { ok: true };
}
