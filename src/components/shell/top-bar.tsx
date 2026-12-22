"use client";

import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { isActive, NAV_ITEMS } from "./nav";

/** Desktop top bar: the app name, the current page, and the one gradient action. */
export function TopBar() {
  const pathname = usePathname();
  const { open } = useQuickAdd();
  const page = NAV_ITEMS.find((i) => isActive(pathname, i.href))?.label;

  return (
    <header className="hidden min-h-12 items-center gap-4 md:flex">
      <div className="flex flex-1 items-center gap-3">
        <span className="text-[17px] font-extrabold tracking-tight">HisabNex</span>
        {page && (
          <>
            <span aria-hidden className="h-5 w-px bg-line-strong" />
            <span className="text-[17px] font-semibold">{page}</span>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={() => open()}
        className="flex h-10 items-center gap-1.5 rounded-lg bg-brand-gradient px-4 text-sm font-semibold transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        Add entry
      </button>
    </header>
  );
}
