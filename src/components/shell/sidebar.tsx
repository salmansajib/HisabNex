"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

import { isActive, NAV_ITEMS } from "./nav";
import { RailTooltip } from "./rail-tooltip";
import { ThemeSwitchButton } from "./theme-toggle";

/**
 * Slim icon rail (desktop). Flat: card fill and a 1px border, no shadow.
 * The active page is a solid primary square; names show as tooltips on hover and focus.
 * `account` is the signed-in user's avatar and sign-out, rendered on the server.
 */
export function Sidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-[76px] shrink-0 flex-col items-center gap-2 border-r border-border bg-card py-4 md:flex">
      <Link
        href="/dashboard"
        aria-label="HisabNex home"
        className="group relative mb-4 flex size-10 items-center justify-center rounded-lg bg-brand-gradient text-[17px] font-extrabold"
      >
        H
        <RailTooltip>HisabNex</RailTooltip>
      </Link>

      <nav aria-label="Main" className="flex flex-col items-center gap-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex size-11 items-center justify-center rounded-lg transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-sunken hover:text-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              <RailTooltip>{label}</RailTooltip>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3">
        <ThemeSwitchButton withTooltip />
        {account}
      </div>
    </aside>
  );
}
