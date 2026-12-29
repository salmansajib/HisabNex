import { format, parseISO } from "date-fns";

import { formatMoney } from "./format";

/** What a shared line needs from a ledger entry. Notes are left out: they are private. */
export type SharedEntry = { date: string; type: "gave" | "got"; amount: number; credit: boolean; balanceBefore: number };

const day = (date: string) => format(parseISO(date), "d MMM yyyy");

/** `ledgerEntryLabel` in the user's own voice, because the other person reads it. */
function said(e: SharedEntry) {
  if (e.credit) return "I bought on credit";
  if (e.type === "gave") return e.balanceBefore < 0 ? "I paid you back" : "I lent you";
  return e.balanceBefore > 0 ? "You paid me back" : "I borrowed";
}

/** The balance and the latest entries as plain text, written to the contact. `entries` is newest first. */
export function statementText({ balance, entries, total, today }: { balance: number; entries: SharedEntry[]; total: number; today: string }) {
  const standing =
    balance === 0 ? "We are all settled." : balance > 0 ? `You owe me ${formatMoney(balance)}.` : `I owe you ${formatMoney(balance)}.`;
  const lines = [`Our account on ${day(today)}`, standing];
  if (entries.length > 0) {
    lines.push("", total > entries.length ? `Last ${entries.length} of ${total} entries:` : "Entries:");
    lines.push(...entries.map((e) => `${day(e.date)}: ${said(e)} ${formatMoney(e.amount)}`));
  }
  return lines.join("\n");
}

export const reminderText = (name: string, balance: number) =>
  `Hi ${name}, a quick reminder that you have ${formatMoney(balance)} left to pay me. Thank you!`;

/** A phone number as it goes in a tel: or sms: link. */
export const dialable = (phone: string) => phone.replace(/[^\d+]/g, "");
