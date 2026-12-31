import type { ExpenseWithCategory, LedgerEntryView } from "@/lib/data";
import type { OutboxEntry } from "@/lib/offline/db";
import type { PaymentMethod } from "@/types/database";

/** "credit": bought on credit (বাকিতে কেনা). */
export type EntryKind = "expense" | "credit" | "gave" | "got";

/**
 * An existing entry, as the entry sheet edits it. `id` is the expense id for
 * "expense", and the ledger entry id for "gave", "got" and "credit".
 */
export type EntryEdit = {
  id: string;
  kind: EntryKind;
  amount: number;
  date: string;
  note: string;
  contactId?: string;
  categoryId?: string;
  paymentMethod?: PaymentMethod;
  /** Only on this device so far: still to be sent, or refused by the server. */
  unsent?: "waiting" | "rejected";
};

/** Balance effect of a ledger entry: gave raises it, got (incl. credit) lowers it. */
export const signedAmount = (e: { kind: EntryKind; amount: number }) =>
  e.kind === "gave" ? e.amount : e.kind === "expense" ? 0 : -e.amount;

export function editFromLedger(e: LedgerEntryView): EntryEdit {
  return {
    id: e.id,
    kind: e.purchase ? "credit" : e.type,
    amount: e.amount,
    date: e.entry_date,
    note: e.note ?? "",
    contactId: e.contact_id,
    categoryId: e.purchase?.category_id ?? undefined,
    unsent: e.waiting && "waiting",
  };
}

/** A credit purchase opens as its ledger entry, so both rows stay in step. */
export function editFromExpense(e: ExpenseWithCategory): EntryEdit {
  if (e.ledger_entry_id) {
    return {
      id: e.ledger_entry_id,
      kind: "credit",
      amount: e.amount,
      date: e.expense_date,
      note: e.note ?? "",
      contactId: e.creditFrom?.id,
      categoryId: e.category_id ?? undefined,
      unsent: e.waiting && "waiting",
    };
  }
  return {
    id: e.id,
    kind: "expense",
    amount: e.amount,
    date: e.expense_date,
    note: e.note ?? "",
    categoryId: e.category_id ?? undefined,
    paymentMethod: e.payment_method,
    unsent: e.waiting && "waiting",
  };
}

/** An entry the server refused, to be fixed and sent again. */
export function editFromOutbox({ id, input }: OutboxEntry): EntryEdit {
  return {
    id,
    kind: input.kind,
    amount: input.amount,
    date: input.date,
    note: input.note ?? "",
    contactId: "contactId" in input ? input.contactId : undefined,
    categoryId: "categoryId" in input ? input.categoryId : undefined,
    paymentMethod: input.kind === "expense" ? input.paymentMethod : undefined,
    unsent: "rejected",
  };
}
