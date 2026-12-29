"use client";

import { BellRing, MessageSquare, MoreHorizontal, Pencil, Phone, Share, Trash2, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AddContactForm, ContactSheet, type EditableContact } from "@/components/hisab/add-contact";
import { DeleteContact, type ManagedContact } from "@/components/hisab/delete-contact";
import { RailTooltip } from "@/components/shell/rail-tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { dialable, reminderText } from "@/lib/contact-message";
import { button, iconButton } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** The device's share sheet, or the clipboard where there is none. True once it is shared or copied. */
async function shareText(text: string, copied: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return true;
    } catch (e) {
      // They closed the share sheet. Anything else falls back to copying.
      if (e instanceof DOMException && e.name === "AbortError") return false;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast.success(copied);
    return true;
  } catch {
    toast.error("Couldn’t share or copy it on this device");
    return false;
  }
}

function EditContact({
  contact,
  open,
  onOpenChange,
  forPhone = false,
}: {
  contact: EditableContact;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opened by Call, because there is no number yet. */
  forPhone?: boolean;
}) {
  return (
    <ContactSheet
      open={open}
      onOpenChange={onOpenChange}
      title={forPhone ? "Add a phone number" : "Edit contact"}
      description={forPhone ? `Save a number for ${contact.name} to call them from here.` : "Their name, phone number and note."}
    >
      {(isDesktop) => (
        <AddContactForm
          bare
          contact={contact}
          autoFocus={isDesktop}
          focus={forPhone ? "phone" : "name"}
          onAdded={(saved) => {
            onOpenChange(false);
            toast.success(`Saved “${saved.name}”`);
          }}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </ContactSheet>
  );
}

/** The three dots on a contact's page: edit or delete them. */
export function ContactMenu({ contact }: { contact: ManagedContact }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const item = "h-11 gap-2.5 px-2.5 font-semibold";

  return (
    <>
      {/* Not modal, so it doesn't hold the page while the dialog it opens takes over. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger aria-label="More options" className={cn(iconButton, "glass text-foreground")}>
          <MoreHorizontal className="size-5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-48">
          <DropdownMenuItem className={item} onSelect={() => setEditing(true)}>
            <Pencil className="size-4" aria-hidden />
            Edit contact
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" className={item} onSelect={() => setDeleting(true)}>
            <Trash2 className="size-4" aria-hidden />
            Delete contact
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditContact contact={contact} open={editing} onOpenChange={setEditing} />
      <DeleteContact
        contact={contact}
        open={deleting}
        onOpenChange={setDeleting}
        // Replaced, so Back doesn't return to a contact that is gone.
        onDeleted={() => router.replace("/ledger")}
      />
    </>
  );
}

/**
 * Remind (only when they owe you), Share and Call. Nothing is sent from here: the user sends it.
 * `compact` is a row of icons with tooltips, for the page header on wider screens.
 */
export function ContactQuickActions({
  contact,
  statement,
  compact = false,
  className,
}: {
  contact: ManagedContact;
  statement: string;
  compact?: boolean;
  className?: string;
}) {
  const [reminding, setReminding] = useState(false);
  const [addingPhone, setAddingPhone] = useState(false);
  const owesYou = contact.balance > 0;
  const style = compact
    ? cn(iconButton, "glass group relative text-foreground")
    : cn(button.quiet, "px-2 max-[359px]:gap-1 max-[359px]:px-1 max-[359px]:text-xs");
  const face = (Icon: LucideIcon, label: string) => (
    <>
      <Icon className={cn("shrink-0", compact ? "size-[18px]" : "size-4")} aria-hidden />
      {compact ? <RailTooltip below>{label}</RailTooltip> : label}
    </>
  );
  const named = (label: string) => ({ "aria-label": compact ? label : undefined, className: style });

  return (
    <div className={cn(compact ? "flex gap-2" : cn("grid gap-2", owesYou ? "grid-cols-3" : "grid-cols-2"), className)}>
      {owesYou && (
        <button type="button" onClick={() => setReminding(true)} {...named("Remind")}>
          {face(BellRing, "Remind")}
        </button>
      )}
      <button type="button" onClick={() => shareText(statement, "Statement copied")} {...named("Share")}>
        {face(Share, "Share")}
      </button>
      {contact.phone ? (
        <a href={`tel:${dialable(contact.phone)}`} {...named("Call")}>
          {face(Phone, "Call")}
        </a>
      ) : (
        <button type="button" onClick={() => setAddingPhone(true)} {...named("Call")}>
          {face(Phone, "Call")}
        </button>
      )}

      <ContactSheet
        open={reminding}
        onOpenChange={setReminding}
        title={`Remind ${contact.name}`}
        description="Check the message, then send it yourself."
      >
        {() => <Reminder contact={contact} onDone={() => setReminding(false)} />}
      </ContactSheet>
      <EditContact forPhone contact={contact} open={addingPhone} onOpenChange={setAddingPhone} />
    </div>
  );
}

function Reminder({ contact, onDone }: { contact: ManagedContact; onDone: () => void }) {
  const [text, setText] = useState(() => reminderText(contact.name, contact.balance));
  const empty = text.trim() === "";
  return (
    <div className="flex flex-col gap-4">
      <textarea
        aria-label="Message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        maxLength={500}
        className="w-full resize-none rounded-lg bg-sunken px-4 py-3 text-[15px] leading-6 font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary/40 pointer-coarse:text-base"
      />
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={empty}
          onClick={async () => {
            if (await shareText(text, "Message copied")) onDone();
          }}
          className={contact.phone ? button.quiet : button.primary}
        >
          <Share className="size-4 shrink-0" aria-hidden />
          Share
        </button>
        {contact.phone && !empty && (
          // "?&body=" is the form that both iPhone and Android read.
          <a href={`sms:${dialable(contact.phone)}?&body=${encodeURIComponent(text)}`} onClick={onDone} className={button.primary}>
            <MessageSquare className="size-4 shrink-0" aria-hidden />
            Text message
          </a>
        )}
      </div>
    </div>
  );
}
