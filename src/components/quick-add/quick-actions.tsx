"use client";

import { ArrowDownLeft, ArrowUpRight, Plus, ShoppingBag } from "lucide-react";
import { button } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { useQuickAdd, type QuickAddPreset } from "./quick-add-context";

/** "On credit · Expense · Gave money · Got money" pills on the dashboard. */
export function QuickActions({ className }: { className?: string }) {
  const { open } = useQuickAdd();
  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <button type="button" className={button.surface} onClick={() => open({ kind: "credit" })}>
        <ShoppingBag className="size-4 text-primary" strokeWidth={2.5} aria-hidden />On credit
      </button>
      <button type="button" className={button.surface} onClick={() => open({ kind: "expense" })}>
        <Plus className="size-4 text-primary" strokeWidth={2.5} aria-hidden />Expense
      </button>
      <button type="button" className={button.surface} onClick={() => open({ kind: "gave" })}>
        <ArrowUpRight className="size-4 text-give" strokeWidth={2.5} aria-hidden />Gave money
      </button>
      <button type="button" className={button.surface} onClick={() => open({ kind: "got" })}>
        <ArrowDownLeft className="size-4 text-get" strokeWidth={2.5} aria-hidden />Got money
      </button>
    </div>
  );
}

/**
 * "On credit / Gave money / Got money" bar pinned to the bottom of a contact statement.
 * Sized by its own width, not the screen's: on tablets it sits in a narrow column, so the
 * icons only show once there is room for them beside the labels.
 */
export function EntryActionBar({ contactId }: { contactId: string }) {
  const { open } = useQuickAdd();
  const go = (p: QuickAddPreset) => () => open({ ...p, contactId });
  return (
    <div className="glass @container fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-3 gap-2 rounded-full p-1.5 md:static md:inset-auto md:max-w-md">
      <button type="button" onClick={go({ kind: "credit" })} className={cn(button.primary, "gap-1 px-1 text-[13px] max-[359px]:text-xs @[400px]:text-sm")}>
        <ShoppingBag className="hidden size-3.5 shrink-0 @[330px]:block @[400px]:size-4" strokeWidth={2.5} aria-hidden />On credit
      </button>
      <button type="button" onClick={go({ kind: "gave" })} className={cn(button.gave, "gap-1 px-1 text-[13px] max-[359px]:text-xs @[400px]:text-sm")}>
        <ArrowUpRight className="hidden size-3.5 shrink-0 @[330px]:block @[400px]:size-4" strokeWidth={2.5} aria-hidden />Gave money
      </button>
      <button type="button" onClick={go({ kind: "got" })} className={cn(button.got, "gap-1 px-1 text-[13px] max-[359px]:text-xs @[400px]:text-sm")}>
        <ArrowDownLeft className="hidden size-3.5 shrink-0 @[330px]:block @[400px]:size-4" strokeWidth={2.5} aria-hidden />Got money
      </button>
    </div>
  );
}
