import { differenceInCalendarDays, format, parseISO } from "date-fns";

import type { PaymentMethod } from "@/types/database";

// South-Asian digit grouping: ৳1,00,000
const money = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** "৳32,700". With `sign`, expenses read "−৳850". */
export function formatMoney(amount: number, opts: { sign?: "minus" } = {}) {
  const text = `৳${money.format(Math.abs(amount))}`;
  return opts.sign === "minus" ? `−${text}` : text;
}

const money2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** An amount short enough to sit on a chart, without the sign: "3,640", "1.2L" from a lakh up. */
export const formatBrief = (amount: number) =>
  amount >= 99_999.5 ? `${Math.round(amount / 10_000) / 10}L` : amount < 1 ? "<1" : money.format(Math.round(amount));

/** A hero amount in two parts, so its decimals can be dimmed: "−৳61,300" and ".63". */
export function splitMoney(value: number) {
  const text = `${value < 0 ? "−" : ""}৳${money2.format(Math.abs(value))}`;
  const dot = text.lastIndexOf(".");
  return { whole: text.slice(0, dot), fraction: text.slice(dot) };
}

/** A part of a whole, 0 to 1: "35%", or "<1%" when it would round to nothing. */
export const formatShare = (share: number) => (share > 0 && share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);

/** How much of everything given or borrowed has been paid back, 0 to 1 and in words. */
export function paidBack(balance: number, gave: number, got: number) {
  const most = Math.max(gave, got);
  const share = most > 0 ? Math.min(gave, got) / most : 0;
  // Never "100%" while something is still owed.
  return { share, percent: balance !== 0 && share > 0.99 ? "99%" : formatShare(share) };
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

/** Two letters for a badge: "Shofir Tea stall" gives "ST", "Food" gives "FO", "Tea & snacks" gives "TS". */
export function initials(name: string) {
  const words = name.replace(/\(.*?\)/g, "").split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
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

/** The same as `ledgerEntryLabel`, as a sentence with the name: "Paid City Grocery". */
export function ledgerEntryTitle(entry: Parameters<typeof ledgerEntryLabel>[0], name: string) {
  if (entry.purchase) return `Bought at ${name}`;
  if (entry.type === "gave") return entry.balanceBefore < 0 ? `Paid ${name}` : `Lent to ${name}`;
  return entry.balanceBefore > 0 ? `${name} paid you` : `Borrowed from ${name}`;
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

/** "just now", "5 min ago", "2 h ago" or "3 days ago". Both are times in ms. */
export function formatAgo(then: number, now: number) {
  const minutes = Math.floor((now - then) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}
