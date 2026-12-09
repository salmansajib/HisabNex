/**
 * Dummy data used until Supabase is connected.
 * Shapes match the real table rows in src/types/database.ts.
 * Only src/lib/data/index.ts may import this file.
 */
import type { Database } from "@/types/database";

type Tables = Database["public"]["Tables"];
export type Contact = Tables["contacts"]["Row"];
export type LedgerEntry = Tables["ledger_entries"]["Row"];
export type ExpenseCategory = Tables["expense_categories"]["Row"];
export type Expense = Tables["expenses"]["Row"];

/** Fixed "today" so the demo always looks the same (and prerenders cleanly). */
export const MOCK_TODAY = "2026-12-10";

const USER = "00000000-0000-0000-0000-000000000001";
const CREATED = "2026-11-01T09:00:00Z";

const contact = (id: string, name: string, phone: string | null, note: string | null = null): Contact => ({
  id,
  user_id: USER,
  name,
  phone,
  note,
  archived: false,
  created_at: CREATED,
});

export const contacts: Contact[] = [
  contact("rahim-uddin", "Rahim Uddin", "+880 1712-345678", "Neighbour, runs the tea stall"),
  contact("karim-store", "Karim Store", "+880 1819-220011", "Monthly groceries on credit"),
  contact("nusrat-akter", "Nusrat Akter", "+880 1555-781234"),
  contact("tanvir-hasan", "Tanvir Hasan", "+880 1911-004455", "Office colleague"),
  contact("mizan-landlord", "Mizan (Landlord)", "+880 1711-998877"),
  contact("sabbir-rahman", "Sabbir Rahman", "+880 1677-123123"),
  contact("jamal-bhai", "Jamal Bhai", null),
  contact("babul-tea-stall", "Babul Tea Stall", "+880 1822-445566", "Corner shop, pay weekly"),
];

let n = 0;
const entry = (
  contact_id: string,
  type: "gave" | "got",
  amount: number,
  entry_date: string,
  note: string | null,
  due_date: string | null = null,
): LedgerEntry => ({
  id: `le-${++n}`,
  user_id: USER,
  contact_id,
  type,
  amount,
  entry_date,
  due_date,
  note,
  created_at: `${entry_date}T10:00:00Z`,
});

export const ledgerEntries: LedgerEntry[] = [
  entry("rahim-uddin", "gave", 3500, "2026-11-15", "Loan"),
  entry("rahim-uddin", "got", 500, "2026-11-24", "Cash"),
  entry("rahim-uddin", "gave", 3000, "2026-12-02", "Medicine for his mother"),
  entry("rahim-uddin", "got", 1500, "2026-12-08", "Partial repayment · bKash"),
  entry("rahim-uddin", "gave", 2000, "2026-12-10", "Shop advance", "2026-12-20"),

  entry("nusrat-akter", "gave", 7000, "2026-11-25", "Tuition fee help"),
  entry("nusrat-akter", "gave", 5000, "2026-12-06", "Phone purchase", "2027-01-06"),

  entry("tanvir-hasan", "gave", 3500, "2026-11-18", "Lunch & cab, team outing"),
  entry("tanvir-hasan", "gave", 1200, "2026-12-03", "Concert ticket"),

  entry("mizan-landlord", "got", 3050, "2026-11-05", "Borrowed, to adjust against rent"),
  entry("mizan-landlord", "got", 2000, "2026-12-01", "Advance for flat repairs"),

  entry("sabbir-rahman", "gave", 2500, "2026-11-12", "Bike servicing"),
  entry("sabbir-rahman", "gave", 3000, "2026-11-28", "Loan"),

  entry("jamal-bhai", "gave", 4000, "2026-11-20", "Emergency loan"),

  // Paid off last week's tea & cigarettes; the credit purchases are further down.
  entry("babul-tea-stall", "gave", 140, "2026-12-05", "Paid last week’s bill"),
];

const category = (id: string, name: string, color: string, icon: string): ExpenseCategory => ({
  id,
  user_id: USER,
  name,
  color,
  icon,
  created_at: CREATED,
});

export const categories: ExpenseCategory[] = [
  category("food", "Food", "#f97316", "utensils"),
  category("transport", "Transport", "#3b82f6", "bus"),
  category("bills", "Bills", "#eab308", "receipt"),
  category("rent", "Rent", "#8b5cf6", "home"),
  category("shopping", "Shopping", "#ec4899", "shopping-bag"),
  category("health", "Health", "#10b981", "heart-pulse"),
  category("entertainment", "Entertainment", "#06b6d4", "film"),
  category("tea-snacks", "Tea & snacks", "#b45309", "coffee"),
  category("cigarettes", "Cigarettes", "#84cc16", "cigarette"),
  category("other", "Other", "#737373", "circle-ellipsis"),
];

let m = 0;
const expense = (
  expense_date: string,
  category_id: string,
  amount: number,
  payment_method: Expense["payment_method"],
  note: string,
  ledger_entry_id: string | null = null,
): Expense => ({
  id: `ex-${++m}`,
  user_id: USER,
  category_id,
  amount,
  expense_date,
  payment_method,
  note,
  ledger_entry_id,
  created_at: `${expense_date}T12:00:00Z`,
});

export const expenses: Expense[] = [
  // December 2026 — ৳24,380 paid + ৳1,750 bought on credit (below)
  expense("2026-12-10", "food", 850, "card", "Lunch · Sultan’s Dine"),
  expense("2026-12-10", "transport", 120, "cash", "Rickshaw"),
  expense("2026-12-09", "food", 800, "cash", "Groceries · Shwapno"),
  expense("2026-12-09", "transport", 320, "mobile_wallet", "Uber to office"),
  expense("2026-12-08", "bills", 2400, "bank", "Electricity bill"),
  expense("2026-12-07", "food", 1450, "card", "Dinner with family"),
  expense("2026-12-07", "entertainment", 1000, "card", "Cinema"),
  expense("2026-12-06", "transport", 1940, "cash", "Bus tickets to Sylhet"),
  expense("2026-12-06", "shopping", 2370, "card", "Winter jacket"),
  expense("2026-12-05", "food", 2280, "cash", "Monthly groceries"),
  expense("2026-12-05", "bills", 1200, "mobile_wallet", "Internet"),
  expense("2026-12-04", "transport", 2500, "card", "Fuel"),
  expense("2026-12-04", "health", 1500, "cash", "Pharmacy"),
  expense("2026-12-03", "food", 650, "mobile_wallet", "Foodpanda"),
  expense("2026-12-02", "food", 2500, "cash", "Fish market"),
  expense("2026-12-01", "bills", 2500, "bank", "Gas & water"),

  // November 2026
  expense("2026-11-28", "food", 1200, "cash", "Groceries"),
  expense("2026-11-20", "rent", 15000, "bank", "November rent"),
  expense("2026-11-15", "bills", 2300, "bank", "Electricity bill"),
  expense("2026-11-10", "transport", 600, "mobile_wallet", "Pathao rides"),
];

/**
 * Credit purchases (বাকিতে কেনা): each one is a 'got' ledger entry (I owe the shop)
 * plus an expense with payment_method 'credit' linked to it, the same two rows
 * the `add_credit_purchase` SQL function writes.
 */
const credit = (contact_id: string, date: string, category_id: string, amount: number, note: string) => {
  const e = entry(contact_id, "got", amount, date, note);
  ledgerEntries.push(e);
  expenses.push(expense(date, category_id, amount, "credit", note, e.id));
};

credit("karim-store", "2026-11-20", "food", 7700, "Monthly groceries");
credit("karim-store", "2026-12-09", "bills", 1500, "Cooking gas cylinder");

credit("babul-tea-stall", "2026-11-30", "tea-snacks", 60, "4 cups of tea");
credit("babul-tea-stall", "2026-12-02", "cigarettes", 80, "Half a pack");
credit("babul-tea-stall", "2026-12-07", "tea-snacks", 30, "2 cups of tea");
credit("babul-tea-stall", "2026-12-08", "cigarettes", 40, "2 sticks");
credit("babul-tea-stall", "2026-12-10", "tea-snacks", 100, "Tea & biscuits with friends");
