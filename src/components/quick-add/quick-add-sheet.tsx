"use client";

import { format, parseISO } from "date-fns";
import { Delete, PencilLine, Trash2 } from "lucide-react";
import { useOffline } from "next/offline";
import { Suspense, useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { button, field, fieldInput } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { AddCategoryForm } from "@/components/hisab/add-category";
import { AddContactForm } from "@/components/hisab/add-contact";
import { CategoryIcon, ContactAvatar } from "@/components/hisab/bits";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { removeEntry, submitEntry } from "@/lib/data/actions";
import { useIsOfflineApp, useNeedsConnection } from "@/components/offline/connection";
import { reopen } from "@/components/offline/offline-app-link";
import { signedAmount, type EntryEdit } from "@/lib/entry-edit";
import { addEntry, discardEntry, usesOutbox } from "@/lib/offline/sync";
import { useMediaQuery } from "@/hooks/use-media-query";
import { balanceLabel, formatDayLabel, formatMoney, ledgerEntryLabel } from "@/lib/format";
import { newId } from "@/lib/new-id";
import { entryErrors, entrySchema, type EntryInput } from "@/lib/validations/entry";
import type { PaymentMethod } from "@/types/database";
import { DateField, KindTabs, PaidWithField, TilePicker } from "./entry-fields";
import { useQuickAdd, useQuickAddOptions, type EntryKind } from "./quick-add-context";

const KINDS: { value: EntryKind; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "credit", label: "On credit" },
  { value: "gave", label: "Gave money" },
  { value: "got", label: "Got money" },
];

/** The fields that belong to the kind of entry. They fade in when it changes. */
const swapped = "flex min-w-0 animate-in flex-col gap-3 duration-200 fade-in-0";

/** An entry keeps its kind: to change it, delete it and add a new one. So the title names it. */
const EDIT_TITLES: Record<EntryKind, string> = {
  expense: "Edit expense",
  credit: "Edit credit purchase",
  gave: "Edit money given",
  got: "Edit money received",
};

/** Says when to use each kind, until a person is picked and the balance preview takes over. */
const HINTS: Partial<Record<EntryKind, string>> = {
  credit: "Buy now, pay later. Counts as spending today.",
  gave: "You lent them money, or paid back what you owed them.",
  got: "They paid you back, or you borrowed from them.",
};
const ON_DEVICE = "Saved on this device";
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"] as const;

export function QuickAddSheet() {
  const { isOpen, setOpen, preset } = useQuickAdd();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  // Remount the form each time it opens so it starts from the preset.
  const formKey = `${isOpen}-${preset.kind ?? ""}-${preset.contactId ?? ""}-${preset.edit?.id ?? ""}`;
  const { edit } = preset;
  const title = !edit ? "New entry" : edit.unsent === "waiting" ? "Waiting to sync" : edit.unsent ? "Fix entry" : EDIT_TITLES[edit.kind];
  const description = !edit
    ? "Add an expense, a credit purchase or a ledger entry."
    : edit.unsent === "waiting"
      ? "This entry is only on this device so far."
      : "Change or delete this entry.";
  const form = (keypad: boolean) =>
    edit?.unsent === "waiting" ? <WaitingEntry key={formKey} edit={edit} /> : <QuickAddForm key={formKey} keypad={keypad} />;

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={setOpen}>
        <DialogContent className="glass-sheet max-h-[calc(100dvh-2rem)] w-full grid-cols-1 gap-0 overflow-y-auto rounded-xl p-6 sm:max-w-lg">
          <DialogTitle className={cn("flex h-9 items-center pr-12 text-lg font-bold", preset.edit && "mb-3")}>{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          <Suspense fallback={<FormSkeleton />}>
            {form(false)}
          </Suspense>
        </DialogContent>
      </Dialog>
    );
  }

  // autoFocus: vaul otherwise leaves focus on the dock's + button, which it then aria-hides.
  return (
    <Drawer open={isOpen} onOpenChange={setOpen} autoFocus>
      <DrawerContent className="glass-sheet border-x-0 border-b-0">
        <DrawerTitle className={preset.edit ? "px-4 pt-3 text-lg font-bold" : "sr-only"}>{title}</DrawerTitle>
        <DrawerDescription className="sr-only">{description}</DrawerDescription>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Suspense fallback={<FormSkeleton />}>
            {form(true)}
          </Suspense>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function FormSkeleton() {
  return <div className="h-96 animate-pulse rounded-lg bg-sunken" aria-label="Loading" />;
}

/**
 * An entry that hasn't been sent. It can be removed but not changed: a try to send it may have
 * reached the server without an answer, and then the server keeps what it got first.
 */
function WaitingEntry({ edit }: { edit: EntryEdit }) {
  const { setOpen } = useQuickAdd();
  const { contacts, categories, today } = useQuickAddOptions();
  const [removing, setRemoving] = useState(false);
  const money = formatMoney(edit.amount);
  const kind = KINDS.find((k) => k.value === edit.kind)?.label;
  const details = [
    kind,
    contacts.find((c) => c.id === edit.contactId)?.name,
    categories.find((c) => c.id === edit.categoryId)?.name,
    formatDayLabel(edit.date, today),
    edit.note,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 rounded-lg bg-sunken p-4">
        <span className="tabular text-2xl font-bold tracking-tight">{money}</span>
        <span className="text-[13px] text-muted-foreground">{details.join(" · ")}</span>
      </div>
      <p className="px-1 text-[13px] text-muted-foreground">
        It’s saved on this device and will sync once you’re online. To change it now, remove it and add it again.
      </p>
      <button type="button" onClick={() => setRemoving(true)} className={button.danger}>
        <Trash2 className="size-4" aria-hidden />
        Remove entry
      </button>
      <ConfirmDelete
        local
        open={removing}
        onOpenChange={setRemoving}
        title="Remove this entry?"
        description="It hasn’t been synced yet, so this can’t be undone."
        consequences={[`${[kind, ...details.slice(1, 2)].join(" · ")}, ${money}.`]}
        confirmLabel="Remove entry"
        onConfirm={async () => {
          if (await discardEntry(edit.id)) toast.success("Entry removed");
          else toast.info("It has just been synced. Open it again to delete it.");
          setOpen(false);
        }}
      />
    </div>
  );
}

function QuickAddForm({ keypad }: { keypad: boolean }) {
  const { preset, setOpen } = useQuickAdd();
  const { contacts, categories, today } = useQuickAddOptions();

  const start = preset.edit;
  // One that the server refused is still a new entry. It only starts with what was typed before.
  const edit = start?.unsent ? undefined : start;
  // Whoever or whatever it was for may be gone, which is a reason to be refused.
  const still = (list: { id: string }[], id = "") => (list.some((x) => x.id === id) ? id : "");
  const [kind, setKind] = useState<EntryKind>(start?.kind ?? preset.kind ?? "expense");
  const [amount, setAmount] = useState(start ? String(start.amount) : "");
  // Starts empty, so a quick save can't file the entry under a category nobody chose.
  const [categoryId, setCategoryId] = useState(() => still(categories, start?.categoryId));
  const [addingCategory, setAddingCategory] = useState(false);
  const [contactId, setContactId] = useState(() => still(contacts, start?.contactId ?? preset.contactId));
  const [addingContact, setAddingContact] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(start?.paymentMethod ?? "cash");
  const [date, setDate] = useState(start?.date ?? today);
  const [note, setNote] = useState(start?.note ?? "");
  // Why a save failed. Problems with one field show next to that field instead.
  const [error, setError] = useState<string | null>(null);
  // Nothing is marked until Save is pressed. After that, each message goes as its field is fixed.
  const [checked, setChecked] = useState(false);
  const amountErrorId = useId();
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isOffline = useOffline();
  // One id per opened form, so sending the same entry again can't add it twice.
  const [entryId] = useState(() => (start?.unsent ? start.id : newId()));
  const offlineApp = useIsOfflineApp();
  // A new entry can always be saved on the device. A change can't, and neither can a new person or category.
  const blocked = useNeedsConnection() && Boolean(edit);
  // Offline, a save can finish long after the sheet was closed. It must not close a newer one.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const press = (key: (typeof KEYS)[number]) => {
    setError(null);
    setAmount((a) => {
      if (key === "back") return a.slice(0, -1);
      if (key === "." && a.includes(".")) return a;
      if (a.includes(".") && a.split(".")[1].length >= 2) return a;
      if (a.replace(".", "").length >= 10) return a;
      if (a === "0" && key !== ".") return key;
      return (a === "" && key === "." ? "0" : a) + key;
    });
  };

  /** Through the outbox where the device may keep data, else straight to the server. */
  const save = async (data: EntryInput): Promise<{ ok: true; waiting?: boolean } | { ok: false; error: string }> => {
    if (edit) return submitEntry(data, { mode: "edit", id: edit.id });
    if (usesOutbox()) {
      try {
        const result = await addEntry(entryId, data);
        return result.status === "rejected" ? { ok: false, error: result.error } : { ok: true, waiting: result.status === "waiting" };
      } catch (error) {
        console.error("offline: could not save on this device", error);
      }
    }
    if (offlineApp) return { ok: false, error: "This device couldn’t store the entry. Connect to save it." };
    return submitEntry(data, { mode: "new", id: entryId });
  };

  // An empty amount would count as 0, and get the message for 0.
  const typed = { amount: amount || undefined, date, note };
  const parsed = entrySchema.safeParse(
    kind === "expense"
      ? { kind, ...typed, categoryId, paymentMethod }
      : kind === "credit"
        ? { kind, ...typed, contactId, categoryId }
        : { kind, ...typed, contactId },
  );
  const errors = checked ? entryErrors(parsed.error) : {};

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setChecked(!parsed.success);
    if (!parsed.success) {
      const [name, message] = Object.entries(entryErrors(parsed.error))[0] ?? [];
      const first = e.currentTarget.querySelector<HTMLElement>(`[data-field="${name}"]`);
      if (!first) {
        setError(message ?? "Check the form");
        return;
      }
      // The phone's amount has no input to focus, so it is only scrolled to.
      (first.querySelector("button") ?? first).focus({ preventScroll: true });
      first.scrollIntoView({ block: "nearest" });
      return;
    }
    const data = parsed.data;
    startTransition(async () => {
      const result = await save(data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const money = formatMoney(data.amount);
      if (result.waiting) {
        // The figures on a page from the server don't have it, so go on in the offline app, which does.
        if (!offlineApp && reopen(ON_DEVICE)) return;
        toast.success(ON_DEVICE, { description: "It will sync when you’re online." });
      } else if (edit) {
        toast.success("Changes saved", {
          description: data.kind === "expense" ? undefined : `${person?.name}: ${balanceLabel(after)}`,
        });
      } else if (data.kind === "expense") {
        toast.success(`Expense of ${money} saved`);
      } else {
        const label = ledgerEntryLabel({
          type: data.kind === "gave" ? "gave" : "got",
          purchase: data.kind === "credit" || null,
          balanceBefore: before,
        });
        toast.success(`${label} ${money} · ${person?.name}`, { description: `Now: ${balanceLabel(after)}` });
      }
      if (mounted.current) setOpen(false);
    });
  };

  /** What deleting this entry changes, for the warning. */
  const deleteConsequences = () => {
    if (!edit) return [];
    const money = formatMoney(edit.amount);
    if (edit.kind === "expense") {
      return [`${money} comes off your spending for ${format(parseISO(edit.date), "MMMM yyyy")}.`];
    }
    const owner = contacts.find((c) => c.id === edit.contactId);
    const list: string[] = [];
    if (edit.kind === "credit") list.push(`The ${money} purchase is also removed from Expenses.`);
    if (owner) {
      list.push(
        `${owner.name}: ${balanceLabel(owner.balance)} → ${balanceLabel(owner.balance - signedAmount(edit))}.`,
      );
    }
    return list;
  };

  const doDelete = async () => {
    if (!edit) return;
    const result = await removeEntry({ table: edit.kind === "expense" ? "expense" : "ledger", id: edit.id });
    if (!result.ok) return result.error;
    toast.success("Entry deleted");
    setOpen(false);
  };

  // Live "before → after" so it's obvious which way the balance moves.
  // When editing, take the entry's old effect out first so it isn't counted twice.
  const person = contacts.find((c) => c.id === contactId);
  const before = person?.balance ?? 0;
  const base = before - (edit && edit.contactId === contactId ? signedAmount(edit) : 0);
  const after = base + (kind === "gave" ? 1 : -1) * (Number(amount) || 0);
  const pickCategory = (id: string) => {
    setCategoryId(id);
    setAddingCategory(false);
    setError(null);
  };
  const pickContact = (id: string) => {
    setContactId(id);
    setAddingContact(false);
    setError(null);
  };
  // A new category or person takes the place of everything below the amount, so there is one thing to do and one solid button.
  const adding = addingCategory || addingContact;
  const categoryPicker = addingCategory ? (
    <AddCategoryForm usedColors={categories.map((c) => c.color)} onAdded={(c) => pickCategory(c.id)} onCancel={() => setAddingCategory(false)} />
  ) : (
    <TilePicker
      name="categoryId"
      legend="Category"
      error={errors.categoryId}
      items={categories.map((c) => ({ id: c.id, label: c.name, visual: <CategoryIcon name={c.name} icon={c.icon} className="size-5" /> }))}
      value={categoryId}
      onChange={pickCategory}
      onNew={() => setAddingCategory(true)}
      // Bought on credit also has people to pick, so one row keeps Save on a phone's screen.
      swipe={keypad ? (kind === "credit" ? 1 : 2) : undefined}
      limit={16}
    />
  );
  const contactPicker = (legend: string) =>
    addingContact ? (
      <AddContactForm onAdded={(c) => pickContact(c.id)} onCancel={() => setAddingContact(false)} />
    ) : (
      <TilePicker
        name="contactId"
        legend={legend}
        error={errors.contactId}
        items={contacts.map((c) => ({ id: c.id, label: c.name, visual: <ContactAvatar id={c.id} name={c.name} className="size-7 text-[11px] text-foreground" /> }))}
        value={contactId}
        onChange={pickContact}
        onNew={() => setAddingContact(true)}
        swipe={keypad ? 1 : undefined}
        limit={8}
      />
    );

  const money = Number(amount) > 0 ? ` ${formatMoney(Number(amount))}` : "";
  const saveLabel = {
    expense: money ? `Save${money}` : "Save expense",
    credit: `Save${money} on credit`,
    gave: `Save${money || " money"} given`,
    got: `Save${money || " money"} received`,
  }[kind];
  const amountText = cn("tabular leading-[1.05] font-medium tracking-[-0.045em]", amount.length > 8 ? "text-4xl" : keypad ? "text-5xl" : "text-[56px]");
  const taka = (
    <span className={cn("mr-[0.14em] -translate-y-[0.62em] text-[0.46em] leading-none", errors.amount ? "text-give" : "text-muted-foreground")}>৳</span>
  );

  return (
    <form onSubmit={submit} className={cn("flex min-w-0 flex-col", keypad ? "gap-3" : "gap-4")} noValidate>
      {!edit && (
        <KindTabs
          options={KINDS}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setAddingCategory(false);
            setAddingContact(false);
            setError(null);
            setChecked(false);
          }}
          className="border-b"
        />
      )}

      <div className="flex min-w-0 flex-col gap-1">
        {keypad ? (
          <div data-field="amount" className={cn("flex items-baseline justify-center", amountText)} aria-live="polite">
            <span className="sr-only">Amount</span>
            {taka}
            <span className={cn("min-w-0 truncate", errors.amount ? "text-give" : !amount && "text-muted-foreground/60")}>{amount || "0"}</span>
          </div>
        ) : (
          <label className={cn("flex cursor-text items-baseline justify-center", amountText)}>
            <span className="sr-only">Amount</span>
            {taka}
            {/* The hidden copy makes the field exactly as wide as the digits, so they stay centered. */}
            <span className="relative min-w-0 overflow-hidden pr-[0.08em]">
              <span aria-hidden className="invisible">{amount || "0"}</span>
              <input
                autoFocus
                data-field="amount"
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={errors.amount ? amountErrorId : undefined}
                inputMode="decimal"
                value={amount}
                placeholder="0"
                onChange={(e) => {
                  // One point and two decimals, as on the phone's number pad. Anything after that is left out.
                  const [valid] = e.target.value.replace(/[^\d.]/g, "").match(/^\d{0,12}(\.\d{0,2})?/) ?? [""];
                  setError(null);
                  setAmount(valid);
                }}
                className={cn(
                  "absolute inset-0 w-full bg-transparent tracking-[inherit] outline-none",
                  errors.amount ? "text-give placeholder:text-give" : "placeholder:text-muted-foreground/60",
                )}
              />
            </span>
          </label>
        )}
        {errors.amount && (
          <p id={amountErrorId} role="alert" className="text-center text-xs font-semibold text-give">
            {errors.amount}
          </p>
        )}
      </div>

      {kind === "expense" ? (
        <div key="expense" className={swapped}>
          {categoryPicker}
        </div>
      ) : (
        <div key="person" className={swapped}>
          {!addingCategory && contactPicker(kind === "credit" ? "Bought from" : kind === "gave" ? "Gave money to" : "Got money from")}
          {kind === "credit" && !addingContact && categoryPicker}
        </div>
      )}

      {!adding && (
        <>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            {kind === "expense" && <PaidWithField value={paymentMethod} onChange={setPaymentMethod} />}
            <DateField value={date} today={today} onChange={setDate} />
            <label className={cn(field, "min-w-0", kind === "expense" && "col-span-2")}>
              <PencilLine className="size-[18px] shrink-0" aria-hidden />
              <span className="sr-only">Note</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note"
                maxLength={200}
                enterKeyHint="done"
                className={fieldInput}
              />
            </label>
          </div>
          {kind !== "expense" &&
            (person ? (
              <p className="flex flex-wrap items-center gap-x-1.5 px-1 pt-1 text-[13px] font-semibold" aria-live="polite">
                <span className="text-muted-foreground">{balanceLabel(before)}</span>
                <span aria-hidden>→</span>
                <span className="sr-only">after this,</span>
                <span className={after > 0 ? "text-get" : after < 0 ? "text-give" : ""}>{balanceLabel(after)}</span>
              </p>
            ) : (
              <p className="px-1 pt-1 text-[13px] text-muted-foreground">{HINTS[kind]}</p>
            ))}
        </div>

        {keypad && (
          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                aria-label={k === "back" ? "Delete digit" : undefined}
                className="glass flex h-11 items-center justify-center rounded-full text-xl font-semibold transition-transform active:scale-95"
              >
                {k === "back" ? <Delete className="size-5" aria-hidden /> : k}
              </button>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="px-1 text-sm font-semibold text-give">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || blocked}
          className={kind === "gave" ? button.gave : kind === "got" ? button.got : button.primary}
        >
          {pending
            ? isOffline
              ? "Waiting for connection…"
              : "Saving…"
            : edit
              ? blocked
                ? "Changes need a connection"
                : "Save changes"
              : saveLabel}
        </button>

        {edit && (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={pending || blocked}
              className={cn(button.danger, "-mt-1")}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete entry
            </button>
            <ConfirmDelete
              open={confirmDelete}
              onOpenChange={setConfirmDelete}
              title={edit.kind === "credit" ? "Delete this credit purchase?" : edit.kind === "expense" ? "Delete this expense?" : "Delete this entry?"}
              description="This can’t be undone."
              consequences={deleteConsequences()}
              confirmLabel="Delete entry"
              onConfirm={doDelete}
            />
          </>
        )}
        </>
      )}
    </form>
  );
}
