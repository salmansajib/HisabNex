"use client";

import type { EntryEdit } from "@/lib/entry-edit";

import { useQuickAdd } from "./quick-add-context";

/** Wraps an entry row so tapping it opens the entry sheet to edit or delete it. */
export function EditEntryButton({
  edit,
  label,
  className,
  children,
}: {
  edit: EntryEdit;
  /** Read by screen readers, e.g. "Edit: Lunch · ৳850". */
  label: string;
  /** `rowTile` or `rowInCard` from "@/lib/ui". */
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useQuickAdd();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => open({ edit })}
      className={className}
    >
      {children}
    </button>
  );
}
