"use client";

import { Plus } from "lucide-react";
import { button } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { useQuickAdd } from "./quick-add-context";

/** The one gradient action on a desktop screen. Opens the quick-add sheet. */
export function AddEntryButton({ className }: { className?: string }) {
  const { open } = useQuickAdd();
  return (
    <button
      type="button"
      onClick={() => open()}
      className={cn(button.gradient, className)}
    >
      <Plus className="size-4" strokeWidth={2.5} aria-hidden />
      Add entry
    </button>
  );
}
