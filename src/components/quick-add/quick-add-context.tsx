"use client";

import { createContext, use, useCallback, useContext, useMemo, useState } from "react";

import type { EntryEdit, EntryKind } from "@/lib/entry-edit";

export type { EntryKind };

/** `edit`: open an existing entry to change or delete it. */
export type QuickAddPreset = { kind?: EntryKind; contactId?: string; edit?: EntryEdit };

export type QuickAddOptions = {
  /** balance: positive = they owe you, negative = you owe them. */
  contacts: { id: string; name: string; balance: number }[];
  categories: { id: string; name: string; color: string | null; icon: string | null }[];
  today: string;
};

type QuickAddState = {
  /** Streams in from the server, or is already here offline. Read it with `useQuickAddOptions()` behind <Suspense>. */
  options: Promise<QuickAddOptions> | QuickAddOptions;
  isOpen: boolean;
  preset: QuickAddPreset;
  open: (preset?: QuickAddPreset) => void;
  setOpen: (open: boolean) => void;
};

const Ctx = createContext<QuickAddState | null>(null);

export function QuickAddProvider({
  children,
  options,
}: {
  options: Promise<QuickAddOptions> | QuickAddOptions;
  children: React.ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  const [preset, setPreset] = useState<QuickAddPreset>({});

  const open = useCallback((p: QuickAddPreset = {}) => {
    setPreset(p);
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ options, isOpen, preset, open, setOpen }), [options, isOpen, preset, open]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuickAdd() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useQuickAdd must be used inside <QuickAddProvider>");
  return ctx;
}

/** Contacts, categories and today for the form. Suspends until they arrive. */
export function useQuickAddOptions() {
  const { options } = useQuickAdd();
  return "then" in options ? use(options) : options;
}
