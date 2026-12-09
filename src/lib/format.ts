import { differenceInCalendarDays, format, parseISO } from "date-fns";

import type { PaymentMethod } from "@/types/database";

// South-Asian digit grouping: ৳1,00,000
const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** "৳32,700". With `sign`, expenses read "−৳850". */
export function formatMoney(amount: number, opts: { sign?: "minus" } = {}) {
  const text = `৳${money.format(Math.abs(amount))}`;
  return opts.sign === "minus" ? `−${text}` : text;
}

/** "Today", "Yesterday", or "Mon, 8 Dec". */
export function formatDayLabel(date: string, today: string) {
  const diff = differenceInCalendarDays(parseISO(today), parseISO(date));
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return format(parseISO(date), "EEE, d MMM");
}

/** "Today", "Yesterday", or "8 Dec". */
export function formatShortDate(date: string, today: string) {
  const diff = differenceInCalendarDays(parseISO(today), parseISO(date));
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return format(parseISO(date), "d MMM");
}

export function formatMonth(month: string) {
  return format(parseISO(`${month}-01`), "MMMM yyyy");
}

export function initials(name: string) {
  const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  cash: "Cash",
  card: "Card",
  mobile_wallet: "Mobile wallet",
  bank: "Bank",
  other: "Other",
  credit: "On credit",
};

/**
 * Plain words for what a ledger entry was. "Gave" and "got" alone are ambiguous,
 * so the balance just before the entry decides which of the two it was:
 * - gave money while you owed them → "You paid back", otherwise → "You lent"
 * - got money while they owed you → "They paid you back", otherwise → "You borrowed"
 */
export function ledgerEntryLabel(entry: { type: "gave" | "got"; purchase: unknown; balanceBefore: number }) {
  if (entry.purchase) return "Bought on credit";
  if (entry.type === "gave") return entry.balanceBefore < 0 ? "You paid back" : "You lent";
  return entry.balanceBefore > 0 ? "They paid you back" : "You borrowed";
}

/** "Owes you ৳500", "You owe ৳170" or "All settled". */
export function balanceLabel(balance: number) {
  if (balance === 0) return "All settled";
  return `${balance > 0 ? "Owes you" : "You owe"} ${formatMoney(balance)}`;
}

/** Stable avatar hue per contact, from the category palette. */
const AVATAR_HUES = ["#3b82f6", "#10b981", "#ec4899", "#8b5cf6", "#f97316", "#06b6d4", "#eab308"];
export function avatarHue(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_HUES[h % AVATAR_HUES.length];
}
