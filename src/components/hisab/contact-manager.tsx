"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AddContactChip, AddContactForm, type EditableContact } from "@/components/hisab/add-contact";
import { ContactAvatar, RowText } from "@/components/hisab/bits";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { removeContact } from "@/lib/data/actions";
import { balanceLabel, formatMoney } from "@/lib/format";

import { iconButton } from "@/lib/ui";
import { cn } from "@/lib/utils";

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
  const list = [`All ${plural(c.entryCount, "ledger entry", "ledger entries")} with ${c.name}.`];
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

/** Settings: every contact, with edit and delete, plus "New". */
export function ContactManager({ contacts }: { contacts: ManagedContact[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Kept after closing so the dialog doesn't change text while it fades out.
  const [deleting, setDeleting] = useState<ManagedContact | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const sorted = [...contacts].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-2">
      {sorted.length === 0 && !adding && (
        <p className="text-[13px] text-muted-foreground">No contacts yet. Add the shops and people you deal with.</p>
      )}

      <ul className="flex flex-col">
        {sorted.map((c) =>
          editing === c.id ? (
            <li key={c.id} className="py-1.5">
              <AddContactForm
                contact={c}
                onAdded={(saved) => {
                  setEditing(null);
                  toast.success(`Saved “${saved.name}”`);
                }}
                onCancel={() => setEditing(null)}
              />
            </li>
          ) : (
            <li key={c.id} className="flex h-16 items-center gap-1">
              <ContactAvatar id={c.id} name={c.name} />
              <span className="ml-2 flex min-w-0 flex-1">
                <RowText title={c.name} detail={[c.phone, balanceLabel(c.balance)].filter(Boolean).join(" · ")} />
              </span>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setEditing(c.id);
                }}
                aria-label={`Edit ${c.name}`}
                className={iconButton}
              >
                <Pencil className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleting(c);
                  setConfirmOpen(true);
                }}
                aria-label={`Delete ${c.name}`}
                className={cn(iconButton, "hover:bg-give/10 hover:text-give")}
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
            </li>
          ),
        )}
      </ul>

      {adding ? (
        <AddContactForm
          onAdded={(c) => {
            setAdding(false);
            toast.success(`Added “${c.name}”`);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <AddContactChip
          onClick={() => {
            setEditing(null);
            setAdding(true);
          }}
          label="New contact"
          className="self-start"
        />
      )}

      <ConfirmDelete
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.name ?? "contact"}?`}
        description={deleting?.entryCount ? "This can’t be undone. It also deletes:" : "This can’t be undone."}
        consequences={deleting ? consequences(deleting) : []}
        confirmLabel="Delete contact"
        onConfirm={async () => {
          if (!deleting) return;
          const result = await removeContact(deleting.id);
          if (!result.ok) return result.error;
          toast.success(`Deleted “${result.name}”`);
        }}
      />
    </div>
  );
}
