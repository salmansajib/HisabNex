"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { useGlide } from "@/components/motion/use-glide";
import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { cn } from "@/lib/utils";

import { DockFrame } from "./dock-frame";
import { IconTooltip } from "./icon-tooltip";
import { isActive, NAV_ITEMS } from "./nav";
import { useCompact } from "./use-compact";

/**
 * The navigation on every screen: a pill that floats at the bottom, with the add button in the
 * middle of the four pages. Names sit under the icons on phones and beside them from `md` up.
 * On phones it shrinks to its icons while you scroll down. The whole pill is scaled, and the icons
 * are scaled back up, so nothing needs a new layout and every target stays 44px.
 * The names are never muted, because anything can pass behind the glass.
 * The active page is on a quiet tile that slides to the next one, and only its icon has the accent.
 */
export function Dock() {
  const pathname = usePathname();
  const { open } = useQuickAdd();
  const { compact, expand } = useCompact(pathname);
  const nav = useGlide<HTMLElement>(NAV_ITEMS.find((i) => isActive(pathname, i.href))?.href);

  const page = ({ href, label, icon: Icon }: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full text-[11px] leading-none font-semibold text-foreground transition active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-primary md:flex-none md:flex-row md:gap-2 md:px-4 md:text-sm",
          !active && "hover:bg-foreground/5",
        )}
      >
        {active && <span data-marker aria-hidden className="absolute inset-0 origin-top-left rounded-full bg-foreground/12" />}
        <Icon className={cn("z-10 size-5 shrink-0 transition-[translate,scale] duration-300 ease-glide max-md:group-data-compact/dock:translate-y-[7.5px] max-md:group-data-compact/dock:scale-[1.13]", active && "text-primary")} aria-hidden />
        <span className="z-10 transition-opacity duration-200 max-md:group-data-compact/dock:opacity-0">{label}</span>
      </Link>
    );
  };

  return (
    // On phones a contact statement has its own "On credit / Gave money / Got money" dock in this spot.
    <DockFrame className={cn(/^\/ledger\/[^/]+/.test(pathname) && "max-md:hidden")}>
      <nav
        ref={nav}
        aria-label="Main"
        data-ink="dock"
        data-compact={compact || undefined}
        // Someone on a keyboard needs the names. A tap doesn't count as visible focus.
        onFocus={(e) => e.target.matches(":focus-visible") && expand()}
        className="group/dock dock relative origin-bottom transition-[scale] duration-300 ease-glide max-md:data-compact:scale-[0.885] flex h-16 w-full max-w-md items-center gap-0.5 p-1.5 md:w-auto md:max-w-none md:gap-1 md:p-2"
      >
        {NAV_ITEMS.slice(0, 2).map(page)}
        <button
          type="button"
          onClick={() => open()}
          aria-label="Add entry"
          className="group relative mx-1 flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-gradient glow-brand transition active:scale-95 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:mx-2 max-md:group-data-compact/dock:not-active:scale-[1.04]"
        >
          <Plus className="size-6" strokeWidth={2.4} aria-hidden />
          <IconTooltip>Add entry</IconTooltip>
        </button>
        {NAV_ITEMS.slice(2).map(page)}
      </nav>
    </DockFrame>
  );
}
