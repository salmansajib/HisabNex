"use client";

import { usePathname } from "next/navigation";

import { AddEntryButton } from "@/components/quick-add/add-entry-button";
import { isActive, NAV_ITEMS } from "./nav";

/** Desktop top bar: the app name, the current page, and, except on Home, the add button. */
export function TopBar() {
  const pathname = usePathname();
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
      {/* Home has the button in its greeting row. */}
      {!isActive(pathname, "/dashboard") && <AddEntryButton />}
    </header>
  );
}
