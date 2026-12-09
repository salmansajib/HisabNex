"use client";

import type { EntryEdit } from "@/lib/entry-edit";
import { cn } from "@/lib/utils";

import { useQuickAdd } from "./quick-add-context";

/** Wraps an entry row so tapping it opens the entry sheet to edit or delete it. */
export function EditEntryButton({
  edit,
  label,
  reveal = true,
  className,
  children,
}: {
  edit: EntryEdit;
  /** Read by screen readers, e.g. "Edit: Lunch · ৳850". */
  label: string;
  /** Joins the parent <Reveal> animation. Off when the row's group already animates. */
  reveal?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useQuickAdd();
  return (
    <button
      type="button"
      data-reveal={reveal || undefined}
      aria-label={label}
      onClick={() => open({ edit })}
      className={cn(
        // The row stays square so its divider runs straight; the hover highlight is a
        // rounded layer behind the content, inset from the dividers.
        "relative isolate w-full text-left focus-visible:outline-none",
        "before:absolute before:inset-x-[-8px] before:inset-y-1 before:-z-10 before:rounded-2xl before:transition-colors",
        "hover:before:bg-muted/60 focus-visible:before:bg-muted/60 active:before:bg-muted/80",
        className,
      )}
    >
      {children}
    </button>
  );
}
