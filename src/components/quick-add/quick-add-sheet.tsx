"use client";

import { format, parseISO, subDays } from "date-fns";
import { CalendarDays, Delete, PencilLine, Trash2 } from "lucide-react";
import { useOffline } from "next/offline";
import { Suspense, useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { button, chip, field, fieldInput } from "@/lib/ui";
import { themed } from "@/lib/themes";
import { cn } from "@/lib/utils";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { AddCategoryChip, AddCategoryForm } from "@/components/hisab/add-category";
import { AddContactChip, AddContactForm } from "@/components/hisab/add-contact";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { Segmented } from "@/components/hisab/segmented";
import { removeEntry, submitEntry } from "@/lib/data/actions";
import { signedAmount } from "@/lib/entry-edit";
import { useMediaQuery } from "@/hooks/use-media-query";
import { balanceLabel, formatMoney, ledgerEntryLabel, paymentMethodLabel } from "@/lib/format";
import { newId } from "@/lib/new-id";
import { entrySchema } from "@/lib/validations/entry";
import type { PaymentMethod } from "@/types/database";
import { useQuickAdd, useQuickAddOptions, type EntryKind } from "./quick-add-context";

const KINDS: { value: EntryKind; label: string; selectedClassName?: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "credit", label: "On credit" },
  { value: "gave", label: "Gave money", selectedClassName: "text-give" },
  { value: "got", label: "Got money", selectedClassName: "text-get" },
];

/** The fields that belong to the kind of entry. They fade in when it changes. */
const swapped = "flex min-w-0 animate-in flex-col gap-4 duration-200 fade-in-0";

/** One line under the person picker saying when to use each kind. */
const HINTS: Partial<Record<EntryKind, string>> = {
  credit: "Bought something now, will pay later. It counts as spending today.",
  gave: "You lent them money, or paid back what you owed them.",
  got: "They paid you back, or you borrowed from them.",
};
const METHODS: PaymentMethod[] = ["cash", "card", "mobile_wallet", "bank"];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"] as const;

export function QuickAddSheet() {
  const { isOpen, setOpen, preset } = useQuickAdd();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  // Remount the form each time it opens so it starts from the preset.
  const formKey = `${isOpen}-${preset.kind ?? ""}-${preset.contactId ?? ""}-${preset.edit?.id ?? ""}`;
  const title = preset.edit ? "Edit entry" : "New entry";
  const description = preset.edit
    ? "Change or delete this entry."
    : "Add an expense, a credit purchase or a ledger entry.";

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={setOpen}>
        <DialogContent className="glass-sheet max-h-[calc(100dvh-2rem)] w-full grid-cols-1 gap-0 overflow-y-auto rounded-xl p-6 sm:max-w-md">
          <DialogTitle className="mb-4 flex h-9 items-center pr-12 text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          <Suspense fallback={<FormSkeleton />}>
            <QuickAddForm key={formKey} keypad={false} />
          </Suspense>
        </DialogContent>
      </Dialog>
    );
  }

  // autoFocus: vaul otherwise leaves focus on the tab bar's + button, which it then aria-hides.
  return (
    <Drawer open={isOpen} onOpenChange={setOpen} autoFocus>
      <DrawerContent className="glass-sheet border-x-0 border-b-0">
        <DrawerTitle className="sr-only">{title}</DrawerTitle>
        <DrawerDescription className="sr-only">{description}</DrawerDescription>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Suspense fallback={<FormSkeleton />}>
            <QuickAddForm key={formKey} keypad />
          </Suspense>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function FormSkeleton() {
  return <div className="h-96 animate-pulse rounded-lg bg-sunken" aria-label="Loading" />;
}

function QuickAddForm({ keypad }: { keypad: boolean }) {
  const { preset, setOpen } = useQuickAdd();
  const { contacts, categories, today } = useQuickAddOptions();
  const yesterday = format(subDays(parseISO(today), 1), "yyyy-MM-dd");
  const dateInputId = useId();

  const edit = preset.edit;
  const [kind, setKind] = useState<EntryKind>(edit?.kind ?? preset.kind ?? "expense");
  const [amount, setAmount] = useState(edit ? String(edit.amount) : "");
  const [categoryId, setCategoryId] = useState(edit?.categoryId ?? categories[0]?.id ?? "");
  const [addingCategory, setAddingCategory] = useState(false);
  const [contactId, setContactId] = useState(edit?.contactId ?? preset.contactId ?? "");
  const [addingContact, setAddingContact] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(edit?.paymentMethod ?? "cash");
  const [date, setDate] = useState(edit?.date ?? today);
  const [note, setNote] = useState(edit?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isOffline = useOffline();
  // One id per opened form, so sending the same entry again can't add it twice.
  const [entryId] = useState(newId);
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = entrySchema.safeParse(
      kind === "expense"
        ? { kind, amount, categoryId, paymentMethod, date, note }
        : kind === "credit"
          ? { kind, amount, contactId, categoryId, date, note }
          : { kind, amount, contactId, date, note },
    );
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    const data = parsed.data;
    startTransition(async () => {
      const result = await submitEntry(data, edit ? { mode: "edit", id: edit.id } : { mode: "new", id: entryId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const money = formatMoney(data.amount);
      if (edit) {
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

  const amountLabel = amount ? `৳${amount}` : "৳0";
  // Live "before → after" so it's obvious which way the balance moves.
  // When editing, take the entry's old effect out first so it isn't counted twice.
  const person = contacts.find((c) => c.id === contactId);
  const before = person?.balance ?? 0;
  const base = before - (edit && edit.contactId === contactId ? signedAmount(edit) : 0);
  const after = base + (kind === "gave" ? 1 : -1) * (Number(amount) || 0);
  // Mobile: one swipeable row. Desktop: no swipe gesture, so wrap instead.
  // The scroller spans the sheet edge to edge (with padding) so selected-chip rings aren't clipped.
  const chipRow = cn(
    "flex gap-2",
    keypad ? "-mx-5 overflow-x-auto scroll-px-5 px-5 py-1 [scrollbar-width:none]" : "flex-wrap pb-1",
  );
  const categoryPicker = (
    <fieldset className="min-w-0">
      <legend className={kind === "credit" ? "mb-2 text-xs font-semibold text-muted-foreground" : "sr-only"}>Category</legend>
      <div className={chipRow}>
        {categories.map((c) => (
          <button key={c.id} type="button" onClick={() => setCategoryId(c.id)} className={chip(categoryId === c.id)} aria-pressed={categoryId === c.id}>
            <span className="size-2 rounded-full" style={{ background: themed(c.color) }} aria-hidden />
            {c.name}
          </button>
        ))}
        {!addingCategory && <AddCategoryChip onClick={() => setAddingCategory(true)} />}
      </div>
      {addingCategory && (
        <div className="mt-2">
          <AddCategoryForm
            usedColors={categories.map((c) => c.color)}
            onAdded={(c) => {
              setCategoryId(c.id);
              setAddingCategory(false);
            }}
            onCancel={() => setAddingCategory(false)}
          />
        </div>
      )}
    </fieldset>
  );

  const contactPicker = (legend: string) => (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-semibold text-muted-foreground">{legend}</legend>
      <div className={chipRow}>
        {contacts.map((c) => (
          <button key={c.id} type="button" onClick={() => setContactId(c.id)} className={chip(contactId === c.id)} aria-pressed={contactId === c.id}>
            {c.name}
          </button>
        ))}
        {!addingContact && <AddContactChip onClick={() => setAddingContact(true)} />}
      </div>
      {addingContact && (
        <div className="mt-2">
          <AddContactForm
            onAdded={(c) => {
              setContactId(c.id);
              setAddingContact(false);
              setError(null);
            }}
            onCancel={() => setAddingContact(false)}
          />
        </div>
      )}
    </fieldset>
  );

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-4" noValidate>
      <Segmented
        label="Entry type"
        value={kind}
        onChange={(k) => {
          setKind(k);
          setError(null);
        }}
        // An entry keeps its kind: to change it, delete it and add a new one.
        options={KINDS.map((k) => ({ ...k, disabled: !!edit && k.value !== kind }))}
      />

      {keypad ? (
        <div className="flex flex-col items-center py-1" aria-live="polite">
          <span className="tabular text-5xl leading-tight font-bold tracking-tight">{amountLabel}</span>
          <span className="text-xs font-medium text-muted-foreground">Amount</span>
        </div>
      ) : (
        <label className="flex flex-col items-center gap-1 py-1">
          <span className="sr-only">Amount</span>
          <div className="flex max-w-full items-baseline justify-center gap-1">
            <span className="text-4xl font-bold text-muted-foreground">৳</span>
            <input
              autoFocus
              inputMode="decimal"
              value={amount}
              placeholder="0"
              onChange={(e) => {
                setError(null);
                setAmount(e.target.value.replace(/[^\d.]/g, ""));
              }}
              style={{ width: `${Math.max(amount.length, 1) + 0.3}ch` }}
              className="tabular max-w-full bg-transparent text-left text-5xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/60"
            />
          </div>
          <span className="text-xs font-medium text-muted-foreground">Amount</span>
        </label>
      )}

      {kind === "expense" ? (
        <div key="expense" className={swapped}>
          {categoryPicker}
          <fieldset className="min-w-0">
            <legend className="sr-only">Paid with</legend>
            <div className={chipRow}>
              {METHODS.map((m) => (
                <button key={m} type="button" onClick={() => setPaymentMethod(m)} className={chip(paymentMethod === m)} aria-pressed={paymentMethod === m}>
                  {paymentMethodLabel[m]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      ) : (
        <div key="person" className={swapped}>
          {contactPicker(kind === "credit" ? "Bought from" : kind === "gave" ? "Gave money to" : "Got money from")}
          {kind === "credit" && categoryPicker}
          <div className="-mt-1 flex flex-col items-center gap-1.5 text-center">
            <p className="text-xs text-muted-foreground">{HINTS[kind]}</p>
            {person && (
              <p className="flex flex-wrap items-center justify-center gap-x-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold" aria-live="polite">
                <span className="text-muted-foreground">{balanceLabel(before)}</span>
                <span aria-hidden>→</span>
                <span className="sr-only">after this,</span>
                <span className={after > 0 ? "text-get" : after < 0 ? "text-give" : ""}>{balanceLabel(after)}</span>
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setDate(today)} className={chip(date === today)} aria-pressed={date === today}>
          Today
        </button>
        <button type="button" onClick={() => setDate(yesterday)} className={chip(date === yesterday)} aria-pressed={date === yesterday}>
          Yesterday
        </button>
        <label htmlFor={dateInputId} className={cn(chip(date !== today && date !== yesterday), "relative cursor-pointer")}>
          <CalendarDays className="size-4" aria-hidden />
          {date !== today && date !== yesterday ? format(parseISO(date), "d MMM yyyy") : "Pick date"}
          <input
            id={dateInputId}
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="absolute inset-0 opacity-0"
            aria-label="Pick a date"
          />
        </label>
      </div>

      <label className={field}>
        <PencilLine className="size-[18px]" aria-hidden />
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
        <p role="alert" className="text-center text-sm font-semibold text-give">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={kind === "gave" ? button.gave : kind === "got" ? button.got : button.primary}
      >
        {pending
          ? isOffline
            ? "Waiting for connection…"
            : "Saving…"
          : edit
            ? "Save changes"
            : { expense: "Save expense", credit: "Save · on credit", gave: "Save · gave money", got: "Save · got money" }[kind]}
      </button>

      {edit && (
        <>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={pending}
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
    </form>
  );
}
