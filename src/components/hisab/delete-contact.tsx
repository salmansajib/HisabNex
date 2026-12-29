"use client";

import { toast } from "sonner";

import type { EditableContact } from "@/components/hisab/add-contact";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { removeContact } from "@/lib/data/actions";
import { formatMoney } from "@/lib/format";

export type ManagedContact = EditableContact & {
  /** Positive: they owe you. Negative: you owe them. */
  balance: number;
  entryCount: number;
  purchaseCount: number;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What else goes when this contact is deleted, for the warning. */
function consequences(c: ManagedContact) {
  if (c.entryCount === 0) return ["They have no entries, so nothing else changes."];
  const list = [`${c.entryCount === 1 ? "The only ledger entry" : `All ${c.entryCount} ledger entries`} with ${c.name}.`];
  if (c.purchaseCount > 0) {
    list.push(`${plural(c.purchaseCount, "credit purchase")} from Expenses, so those months’ totals go down.`);
  }
  if (c.balance !== 0) {
    list.push(
      c.balance > 0
        ? `The ${formatMoney(c.balance)} they still owe you will no longer be tracked.`
        : `The ${formatMoney(c.balance)} you still owe them will no longer be tracked.`,
    );
  }
  return list;
}

/** The warning before a contact is deleted, in Settings and on the contact's own page. */
export function DeleteContact({
  contact,
  open,
  onOpenChange,
  onDeleted,
}: {
  contact: ManagedContact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  return (
    <ConfirmDelete
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${contact?.name ?? "contact"}?`}
      description={contact?.entryCount ? "This can’t be undone. It also deletes:" : "This can’t be undone."}
      consequences={contact ? consequences(contact) : []}
      confirmLabel="Delete contact"
      onConfirm={async () => {
        if (!contact) return;
        const result = await removeContact(contact.id);
        if (!result.ok) return result.error;
        toast.success(`Deleted “${result.name}”`);
        onDeleted?.();
      }}
    />
  );
}
