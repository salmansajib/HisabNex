"use client";

import { NotebookPen, Phone, Plus, Store, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { addContact, editContact } from "@/lib/data/actions";
import { cn } from "@/lib/utils";
import { contactSchema } from "@/lib/validations/contact";

type NewContact = { id: string; name: string };

/** The dashed chip at the end of a contact picker. */
export function AddContactChip({
  onClick,
  label = "New",
  className,
}: {
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-muted-foreground/40 px-3.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <Plus className="size-4" aria-hidden />
      {label}
    </button>
  );
}

export type EditableContact = NewContact & { phone: string | null; note: string | null };

/**
 * Form for a new shop or person, or for editing one when `contact` is given.
 * A <div>, not a <form>, so it can sit inside the quick-add form; Enter still
 * saves. `bare` drops the glass box when it already sits in a sheet of its own.
 */
export function AddContactForm({
  contact,
  onAdded,
  onCancel,
  bare = false,
  autoFocus = true,
}: {
  contact?: EditableContact;
  onAdded: (contact: NewContact) => void;
  onCancel: () => void;
  bare?: boolean;
  autoFocus?: boolean;
}) {
  const [name, setName] = useState(contact?.name ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [note, setNote] = useState(contact?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () => {
    const parsed = contactSchema.safeParse({ name, phone, note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    startTransition(async () => {
      const result = contact ? await editContact(contact.id, parsed.data) : await addContact(parsed.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAdded(result.contact);
    });
  };

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    } else if (e.key === "Escape" && !bare) {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };
  const field = "flex h-11 items-center gap-2.5 rounded-2xl bg-muted px-3.5 text-muted-foreground";
  const input =
    "min-w-0 flex-1 bg-transparent text-[15px] font-medium text-foreground outline-none placeholder:text-muted-foreground";
  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setError(null);
  };

  return (
    <div className={cn("flex flex-col gap-3", !bare && "glass rounded-3xl p-4")} role="group" aria-label={contact ? `Edit ${contact.name}` : "New shop or person"}>
      <label className={field}>
        <Store className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Name</span>
        <input autoFocus={autoFocus} value={name} maxLength={80} placeholder="Shop or person’s name" onChange={edit(setName)} onKeyDown={keys} className={input} />
      </label>
      <label className={field}>
        <Phone className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Phone (optional)</span>
        <input type="tel" inputMode="tel" value={phone} maxLength={20} placeholder="Phone (optional)" onChange={edit(setPhone)} onKeyDown={keys} className={input} />
      </label>
      <label className={field}>
        <NotebookPen className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Note (optional)</span>
        <input value={note} maxLength={200} placeholder="Note, e.g. tea stall near office" onChange={edit(setNote)} onKeyDown={keys} className={input} />
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-9 rounded-full px-4 text-[13px] font-semibold text-muted-foreground">
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="h-9 rounded-full bg-primary px-4 text-[13px] font-bold text-primary-foreground disabled:opacity-60"
        >
          {contact ? (pending ? "Saving…" : "Save") : pending ? "Adding…" : "Add contact"}
        </button>
      </div>
    </div>
  );
}

/** Ledger header: the person-plus button and the sheet it opens. */
export function AddContactButton() {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const router = useRouter();

  const added = (c: NewContact) => {
    setOpen(false);
    toast.success(`Added “${c.name}”`, {
      description: "Demo mode: kept until the server restarts.",
      action: { label: "Open", onClick: () => router.push(`/ledger/${c.id}`) },
    });
  };
  const title = "New contact";
  const description = "A shop or person you buy from on credit, lend to or borrow from.";
  // Remount on open so the form starts empty.
  const form = open && <AddContactForm bare autoFocus={isDesktop} onAdded={added} onCancel={() => setOpen(false)} />;

  return (
    <>
      <button
        type="button"
        aria-label="Add contact"
        onClick={() => setOpen(true)}
        className="glass flex size-11 items-center justify-center rounded-full"
      >
        <UserPlus className="size-5" aria-hidden />
      </button>

      {isDesktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="glass-sheet w-full grid-cols-1 gap-4 rounded-[32px] p-6 sm:max-w-md">
            <div className="flex flex-col gap-1">
              <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">{description}</DialogDescription>
            </div>
            {form}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen} autoFocus>
          <DrawerContent className="glass-sheet rounded-t-[36px]! border-x-0 border-b-0">
            <div className="flex flex-col gap-4 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="flex flex-col gap-1">
                <DrawerTitle className="text-lg font-bold">{title}</DrawerTitle>
                <DrawerDescription className="text-sm text-muted-foreground">{description}</DrawerDescription>
              </div>
              {form}
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}
