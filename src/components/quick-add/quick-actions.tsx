"use client";

import { ArrowDownLeft, ArrowUpRight, ShoppingBag, Wallet } from "lucide-react";
import { DockFrame } from "@/components/shell/dock-frame";
import { button } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { useQuickAdd, type QuickAddPreset } from "./quick-add-context";

/** The four ways to add an entry, as square tiles on Home (phones only). The first is the most used, so it is filled. */
export function QuickActions({ className }: { className?: string }) {
  const { open } = useQuickAdd();
  const actions = [
    { label: "On credit", kind: "credit", icon: ShoppingBag, tone: "" },
    { label: "Expense", kind: "expense", icon: Wallet, tone: "text-primary" },
    { label: "Gave money", kind: "gave", icon: ArrowUpRight, tone: "text-give" },
    { label: "Got money", kind: "got", icon: ArrowDownLeft, tone: "text-get" },
  ] as const;
  return (
    <div className={cn("grid grid-cols-4 gap-2", className)}>
      {actions.map(({ label, kind, icon: Icon, tone }, i) => (
        <button
          key={kind}
          type="button"
          onClick={() => open({ kind })}
          className={cn(
            "flex min-h-[78px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl px-1 text-center text-[11px] leading-tight font-semibold transition active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            i === 0 ? "border border-transparent bg-brand-gradient glow-brand" : "glass-card",
          )}
        >
          <Icon className={cn("size-[22px]", tone)} strokeWidth={2} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

/**
 * "On credit / Gave money / Got money" dock at the bottom of a contact statement, on
 * phones, where the pages are on other screens. The icons only show once there is room for them beside the labels.
 */
export function EntryActionBar({ contactId }: { contactId: string }) {
  const { open } = useQuickAdd();
  const go = (p: QuickAddPreset) => () => open({ ...p, contactId });
  return (
    <DockFrame>
      <div data-ink="dock" className="dock @container grid h-16 w-full max-w-md grid-cols-3 items-center gap-1.5 px-2">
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
    </DockFrame>
  );
}

/**
 * The same three in the balance card on wider screens. The solid one settles the balance:
 * "Got money" when they owe you, "Gave money" when you owe them.
 */
export function EntryActions({ contactId, balance }: { contactId: string; balance: number }) {
  const { open } = useQuickAdd();
  const credit = { label: "On credit", kind: "credit", icon: ShoppingBag } as const;
  const gave = { label: "Gave money", kind: "gave", icon: ArrowUpRight } as const;
  const got = { label: "Got money", kind: "got", icon: ArrowDownLeft } as const;
  const actions = balance > 0 ? [got, gave, credit] : balance < 0 ? [gave, got, credit] : [credit, gave, got];
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(({ label, kind, icon: Icon }, i) => (
        <button key={kind} type="button" onClick={() => open({ kind, contactId })} className={cn(i === 0 ? button.primary : button.quiet, "px-4")}>
          <Icon className="size-4 shrink-0" strokeWidth={2.3} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
