"use client";

import { NotebookPen, Phone, Plus, Store, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { addContact, editContact } from "@/lib/data/actions";
import { useNeedsConnection } from "@/components/offline/connection";
import { button, chipNew, field, fieldInput, iconButton } from "@/lib/ui";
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
        chipNew,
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
  focus = "name",
}: {
  contact?: EditableContact;
  onAdded: (contact: NewContact) => void;
  onCancel: () => void;
  bare?: boolean;
  autoFocus?: boolean;
  /** The field that `autoFocus` goes to. */
  focus?: "name" | "phone";
}) {
  const [name, setName] = useState(contact?.name ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [note, setNote] = useState(contact?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = useNeedsConnection();

  const save = () => {
    if (blocked) return;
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
  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setError(null);
  };

  return (
    <div className={cn("flex flex-col gap-3", !bare && "glass rounded-lg p-4")} role="group" data-keyboard-group aria-label={contact ? `Edit ${contact.name}` : "New shop or person"}>
      <label className={field}>
        <Store className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Name</span>
        <input autoFocus={autoFocus && focus === "name"} value={name} maxLength={80} placeholder="Shop or person’s name" onChange={edit(setName)} onKeyDown={keys} enterKeyHint="done" className={fieldInput} />
      </label>
      <label className={field}>
        <Phone className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Phone (optional)</span>
        <input autoFocus={autoFocus && focus === "phone"} type="tel" inputMode="tel" value={phone} maxLength={20} placeholder="Phone (optional)" onChange={edit(setPhone)} onKeyDown={keys} enterKeyHint="done" className={fieldInput} />
      </label>
      <label className={field}>
        <NotebookPen className="size-[18px] shrink-0" aria-hidden />
        <span className="sr-only">Note (optional)</span>
        <input value={note} maxLength={200} placeholder="Note, e.g. tea stall near office" onChange={edit(setNote)} onKeyDown={keys} enterKeyHint="done" className={fieldInput} />
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={button.quiet}>
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={pending || blocked}
          className={button.primary}
        >
          {blocked ? "Needs a connection" : contact ? (pending ? "Saving…" : "Save") : pending ? "Adding…" : "Add contact"}
        </button>
      </div>
    </div>
  );
}

/**
 * Something about a contact in a dialog on desktop and a drawer on phones.
 * The content mounts on open, so a form in it starts fresh each time.
 */
export function ContactSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: (isDesktop: boolean) => React.ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const content = open && children(isDesktop);

  return isDesktop ? (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-sheet w-full grid-cols-1 gap-4 rounded-xl p-6 sm:max-w-md">
        <div className="flex flex-col gap-1 pr-12">
          <DialogTitle className="flex min-h-9 items-center text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">{description}</DialogDescription>
        </div>
        {content}
      </DialogContent>
    </Dialog>
  ) : (
    <Drawer open={open} onOpenChange={onOpenChange} autoFocus>
      <DrawerContent className="glass-sheet border-x-0 border-b-0">
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col gap-1">
            <DrawerTitle className="text-lg font-bold">{title}</DrawerTitle>
            <DrawerDescription className="text-sm text-muted-foreground">{description}</DrawerDescription>
          </div>
          {content}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Ledger header: the person-plus button and the sheet it opens. */
export function AddContactButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const added = (c: NewContact) => {
    setOpen(false);
    toast.success(`Added “${c.name}”`, {
      action: { label: "Open", onClick: () => router.push(`/ledger/${c.id}`) },
    });
  };

  return (
    <>
      <button
        type="button"
        aria-label="Add contact"
        onClick={() => setOpen(true)}
        className={cn(iconButton, "glass text-foreground")}
      >
        <UserPlus className="size-5" aria-hidden />
      </button>

      <ContactSheet
        open={open}
        onOpenChange={setOpen}
        title="New contact"
        description="A shop or person you buy from on credit, lend to or borrow from."
      >
        {(isDesktop) => <AddContactForm bare autoFocus={isDesktop} onAdded={added} onCancel={() => setOpen(false)} />}
      </ContactSheet>
    </>
  );
}
