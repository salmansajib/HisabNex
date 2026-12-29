"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useGlide } from "@/components/motion/use-glide";
import { cn } from "@/lib/utils";

import { isActive, NAV_ITEMS } from "./nav";
import { RailTooltip } from "./rail-tooltip";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * The sidebar: a card of its own that floats beside the page. From `lg` up every page has its
 * name beside the icon; on tablets it is a slim rail and the names show as tooltips.
 * The active page sits on a quiet tile that slides to the next one, and only its icon has the accent.
 * `account` is the signed-in user's menu, rendered on the server.
 */
export function Sidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const nav = useGlide<HTMLElement>(NAV_ITEMS.find((i) => isActive(pathname, i.href))?.href);

  return (
    <aside className="glass-card sticky top-4 z-40 my-4 ml-4 hidden h-[calc(100dvh-2rem)] w-[76px] shrink-0 flex-col items-center rounded-xl p-3 md:flex lg:w-57 lg:items-stretch">
      <Link
        href="/dashboard"
        aria-label="HisabNex home"
        className={cn("group relative mt-1 mb-5 flex h-11 w-11 items-center justify-center gap-2.5 rounded-lg lg:w-full lg:justify-start lg:px-3", FOCUS)}
      >
        <LogoMark className="h-8 w-auto lg:h-6" />
        <span aria-hidden className="hidden text-lg font-extrabold tracking-[-0.045em] lg:block">
          HisabNex
        </span>
        <RailTooltip className="lg:hidden">HisabNex</RailTooltip>
      </Link>

      <nav ref={nav} aria-label="Main" className="relative flex flex-col items-center gap-1 lg:items-stretch">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-11 w-11 items-center justify-center gap-3 rounded-lg text-sm font-semibold transition active:scale-[0.98] lg:w-full lg:justify-start lg:px-3",
                FOCUS,
                active ? "text-foreground" : "text-muted-foreground hover:bg-sunken/60 hover:text-foreground dark:hover:bg-foreground/5",
              )}
            >
              {active && <span data-marker aria-hidden className="absolute inset-0 origin-top-left rounded-lg bg-sunken dark:bg-foreground/10" />}
              <Icon className={cn("z-10 size-5 shrink-0", active && "text-primary")} aria-hidden />
              <span aria-hidden className="z-10 hidden lg:block">
                {label}
              </span>
              <RailTooltip className="lg:hidden">{label}</RailTooltip>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex w-full flex-col items-center border-t pt-3">{account}</div>
    </aside>
  );
}
