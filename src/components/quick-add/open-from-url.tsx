"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useQuickAdd, type EntryKind } from "./quick-add-context";

const KINDS: readonly string[] = ["expense", "credit", "gave", "got"] satisfies EntryKind[];

/**
 * Opens the quick-add sheet for `?add=expense` (or credit, gave, got). The home screen
 * icon's shortcuts in `manifest.ts` link here. Render it inside <Suspense>.
 */
export function OpenQuickAddFromUrl() {
  const kind = useSearchParams().get("add");
  const { open } = useQuickAdd();

  useEffect(() => {
    if (!kind) return;
    if (KINDS.includes(kind)) open({ kind: kind as EntryKind });
    // Take it out of the address, so going back or reloading doesn't open the sheet again.
    const url = new URL(window.location.href);
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url);
  }, [kind, open]);

  return null;
}
