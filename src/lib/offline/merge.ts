import type { Snapshot } from "@/lib/data/derive";
import type { Copy, OutboxEntry } from "./db";

/** The copy is hidden this long after the last sync, the same as "Keep me signed in" without use. */
export const COPY_LASTS_MS = 7 * 24 * 60 * 60 * 1000;
/** A clock may be set back a little. More than this looks like an attempt to keep an old copy open. */
const CLOCK_SLACK_MS = 24 * 60 * 60 * 1000;

export function isCopyFresh(copy: Pick<Copy, "syncedAt">, now: number) {
  const age = now - copy.syncedAt;
  return age < COPY_LASTS_MS && age > -CLOCK_SLACK_MS;
}

/**
 * The user's rows with the entries that are still in the outbox, so balances and totals
 * count them straight away. Rejected ones are left out: they may never be saved.
 */
export function withOutbox({ snapshot, userId }: Pick<Copy, "snapshot" | "userId">, outbox: OutboxEntry[]): Snapshot {
  const known = new Set([...snapshot.ledgerEntries, ...snapshot.expenses].map((row) => row.id));
  const ledgerEntries = [...snapshot.ledgerEntries];
  const expenses = [...snapshot.expenses];

  for (const { id, createdAt, input, state, userId: owner } of outbox) {
    if (state === "rejected" || owner !== userId || known.has(id)) continue;
    const row = {
      user_id: userId,
      amount: input.amount,
      note: input.note || null,
      created_at: createdAt,
      ...(state === "waiting" && { waiting: true as const }),
    };
    if (input.kind !== "expense") {
      ledgerEntries.push({
        ...row,
        id,
        contact_id: input.contactId,
        type: input.kind === "gave" ? "gave" : "got",
        entry_date: input.date,
        due_date: null,
      });
    }
    if (input.kind === "expense" || input.kind === "credit") {
      const credit = input.kind === "credit";
      expenses.push({
        ...row,
        // The server picks a credit purchase's expense id, so here it only has to be unique.
        id: credit ? `${id}-expense` : id,
        category_id: input.categoryId,
        expense_date: input.date,
        payment_method: input.kind === "expense" ? input.paymentMethod : "credit",
        ledger_entry_id: credit ? id : null,
      });
    }
  }
  return { ...snapshot, ledgerEntries, expenses };
}
