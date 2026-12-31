/**
 * What the screens show, worked out from the user's rows: balances, statements, totals.
 * Plain functions with no server or browser code, so a page from the server and the
 * offline app on the device always come to the same figures.
 */
import { format, parseISO, subDays } from "date-fns";

import type { Database } from "@/types/database";

type Tables = Database["public"]["Tables"];
export type Contact = Tables["contacts"]["Row"];
/** `waiting`: added on this device and not sent yet. Never set on rows from the server. */
type Waiting = { waiting?: true };
export type LedgerEntry = Tables["ledger_entries"]["Row"] & Waiting;
export type ExpenseCategory = Tables["expense_categories"]["Row"];
export type Expense = Tables["expenses"]["Row"] & Waiting;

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

/** All of one user's rows, as they are in the database. */
export type Snapshot = {
  contacts: Contact[];
  ledgerEntries: LedgerEntry[];
  expenses: Expense[];
  categories: ExpenseCategory[];
};

/** The calendar day in Bangladesh, whatever the device or server is set to (the app works in BDT). */
export function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
}

/** The time of day in Bangladesh as a fractional hour, e.g. 13.5 for 1:30 pm. */
export function hourInDhaka() {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  const [hour, minute] = time.split(":").map(Number);
  return hour + minute / 60;
}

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

/** Active contacts with their balance, most recent activity first. */
export function contactsWithBalances(s: Snapshot): ContactWithBalance[] {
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
function dailyBalances(s: Snapshot, today: string, days: number): Record<string, number[]> {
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

/** Everything owed to you and everything you owe. */
export function ledgerTotals(s: Snapshot) {
  const list = contactsWithBalances(s);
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
 * Today is the current total, so it always matches `ledgerTotals`, even with entries dated ahead.
 */
export function netHistory(s: Snapshot, today: string, days: number): NetDay[] {
  const [daily, contacts] = [dailyBalances(s, today, days), contactsWithBalances(s)];
  const paisa = (n: number) => Math.round(n * 100) / 100;
  return Array.from({ length: days }, (_, i) => ({
    date: format(subDays(parseISO(today), days - 1 - i), "yyyy-MM-dd"),
    net: paisa(contacts.reduce((sum, c) => sum + (i === days - 1 ? c.balance : daily[c.id][i]), 0)),
  }));
}

/** Newest first, each row carrying the balance right after it. */
export function statement(s: Snapshot, contactId: string): StatementRow[] {
  let running = 0;
  return s.ledgerEntries
    .filter((e) => e.contact_id === contactId)
    .sort(chronological)
    .map((e) => ({ ...withPurchase(s)(e), runningBalance: (running += signed(e)) }))
    .reverse();
}

/**
 * All expenses, newest first, including credit purchases (they count as spending
 * on the day bought). The Expenses screen filters by month on the client.
 */
export function allExpenses(s: Snapshot): ExpenseWithCategory[] {
  return s.expenses
    .map(withCategory(s))
    .sort((a, b) => byDateDesc({ ...a, date: a.expense_date }, { ...b, date: b.expense_date }));
}

/** month: "2026-12" */
export function categoryTotals(s: Snapshot, month: string): CategoryTotal[] {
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

export function recentActivity(s: Snapshot, limit = 6): ActivityItem[] {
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

/** What the entry form needs to know. */
export const quickAddOptions = (s: Snapshot, today: string) => ({
  today,
  contacts: contactsWithBalances(s).map(({ id, name, balance }) => ({ id, name, balance })),
  categories: s.categories.map(({ id, name, color, icon }) => ({ id, name, color, icon })),
});
