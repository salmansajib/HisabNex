"use client";

import { ArrowDownLeft, ArrowUpRight, Plus, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

import { useQuickAdd, type QuickAddPreset } from "./quick-add-context";

/** "On credit · Expense · Gave money · Got money" glass pills on the dashboard. */
export function QuickActions({ className }: { className?: string }) {
  const { open } = useQuickAdd();
  const pill = "glass flex h-12 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-transform active:scale-[0.97]";
  return (
    <div className={cn("grid grid-cols-2 gap-2.5", className)}>
      <button type="button" className={pill} onClick={() => open({ kind: "credit" })}>
        <ShoppingBag className="size-4 text-primary" strokeWidth={2.5} aria-hidden />On credit
      </button>
      <button type="button" className={pill} onClick={() => open({ kind: "expense" })}>
        <Plus className="size-4 text-primary" strokeWidth={2.5} aria-hidden />Expense
      </button>
      <button type="button" className={pill} onClick={() => open({ kind: "gave" })}>
        <ArrowUpRight className="size-4 text-give" strokeWidth={2.5} aria-hidden />Gave money
      </button>
      <button type="button" className={pill} onClick={() => open({ kind: "got" })}>
        <ArrowDownLeft className="size-4 text-get" strokeWidth={2.5} aria-hidden />Got money
      </button>
    </div>
  );
}

/** "On credit / Gave money / Got money" bar pinned to the bottom of a contact statement. */
export function EntryActionBar({ contactId }: { contactId: string }) {
  const { open } = useQuickAdd();
  const go = (p: QuickAddPreset) => () => open({ ...p, contactId });
  const btn = "flex h-[54px] items-center justify-center gap-1.5 rounded-full text-[15px] font-bold whitespace-nowrap shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform active:scale-[0.98]";
  return (
    <div className="glass fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-3 gap-2 rounded-[34px] p-2 md:static md:inset-auto md:max-w-md">
      <button type="button" onClick={go({ kind: "credit" })} className={cn(btn, "bg-primary text-primary-foreground")}>
        <ShoppingBag className="size-[18px] max-sm:hidden" strokeWidth={2.5} aria-hidden />On credit
      </button>
      <button type="button" onClick={go({ kind: "gave" })} className={cn(btn, "bg-give text-give-foreground")}>
        <ArrowUpRight className="size-[18px] max-sm:hidden" strokeWidth={2.5} aria-hidden />Gave money
      </button>
      <button type="button" onClick={go({ kind: "got" })} className={cn(btn, "bg-get text-get-foreground")}>
        <ArrowDownLeft className="size-[18px] max-sm:hidden" strokeWidth={2.5} aria-hidden />Got money
      </button>
    </div>
  );
}
