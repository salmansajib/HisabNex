"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { isActive, NAV_ITEMS } from "./nav";
import { ThemeToggle } from "./theme-toggle";

/** Floating glass sidebar (desktop). `account` is the signed-in user card, rendered on the server. */
export function Sidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const { open } = useQuickAdd();

  return (
    <aside className="glass sticky top-4 z-40 hidden h-[calc(100dvh-2rem)] w-64 shrink-0 flex-col gap-6 rounded-[28px] p-4 md:flex">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2 pt-1">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-base font-bold text-primary-foreground">
          ৳
        </span>
        <span className="text-lg font-bold tracking-tight">HisabNex</span>
      </Link>

      <button
        type="button"
        onClick={() => open()}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform active:scale-[0.98]"
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        New entry
      </button>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors",
                active
                  ? "bg-glass-hi text-primary shadow-[0_2px_10px_rgb(0_0_0/0.06)]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <span className="px-2 text-xs font-semibold text-muted-foreground">Theme</span>
        <ThemeToggle compact />
        {account && <div className="mt-2 border-t border-border pt-3">{account}</div>}
      </div>
    </aside>
  );
}
