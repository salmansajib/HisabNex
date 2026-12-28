"use client";

import { ArrowDownLeft, ArrowUpRight, ShoppingBag, Wallet } from "lucide-react";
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
 * "On credit / Gave money / Got money" bar pinned to the bottom of a contact statement.
 * Sized by its own width, not the screen's: on tablets it sits in a narrow column, so the
 * icons only show once there is room for them beside the labels.
 */
export function EntryActionBar({ contactId }: { contactId: string }) {
  const { open } = useQuickAdd();
  const go = (p: QuickAddPreset) => () => open({ ...p, contactId });
  return (
    <div className="glass-float @container fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-3 gap-2 rounded-full p-1.5 md:static md:inset-auto md:max-w-md">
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
