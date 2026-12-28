"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useGlide } from "@/components/motion/use-glide";
import { cn } from "@/lib/utils";

import { isActive, NAV_ITEMS } from "./nav";
import { RailTooltip } from "./rail-tooltip";
import { ThemeMenuButton } from "./theme-picker";

/**
 * Slim icon rail (desktop): a card of its own that floats beside the page.
 * Every item is a 44px circle with a 20px icon. The active page sits on a glowing pill that slides to the next one; names show as tooltips on hover and focus.
 * `account` is the signed-in user's avatar and sign-out, rendered on the server.
 */
export function Sidebar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const nav = useGlide<HTMLElement>(NAV_ITEMS.find((i) => isActive(pathname, i.href))?.href);

  return (
    <aside className="glass-card sticky top-4 z-40 my-4 ml-4 hidden h-[calc(100dvh-2rem)] w-[76px] shrink-0 flex-col items-center gap-2 rounded-xl py-4 md:flex">
      <Link
        href="/dashboard"
        aria-label="HisabNex home"
        className="group relative mb-4 flex size-11 items-center justify-center rounded-full"
      >
        <LogoMark className="h-8 w-auto" />
        <RailTooltip>HisabNex</RailTooltip>
      </Link>

      <nav ref={nav} aria-label="Main" className="relative flex flex-col items-center gap-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex size-11 items-center justify-center rounded-full transition active:scale-[0.94]",
                active
                  ? "text-on-gradient"
                  : "text-muted-foreground hover:bg-sunken hover:text-foreground",
              )}
            >
              {active && (
                <span data-marker aria-hidden className="absolute inset-0 origin-top-left rounded-full bg-brand-gradient glow-brand" />
              )}
              <Icon className="z-10 size-5" aria-hidden />
              <RailTooltip>{label}</RailTooltip>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-2">
        <ThemeMenuButton />
        {account}
      </div>
    </aside>
  );
}
