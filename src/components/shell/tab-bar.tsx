"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { isActive, NAV_ITEMS } from "./nav";

/** The add button takes the middle of five equal slots, so the pages sit in 0, 1, 3 and 4. */
const slotOf = (index: number) => (index < 2 ? index : index + 1);

/** Tab bar docked to the bottom of the screen (phones). The light behind the active tab moves like a droplet. */
export function TabBar() {
  const pathname = usePathname();
  const { open } = useQuickAdd();
  const navRef = useRef<HTMLElement>(null);
  const blobRef = useRef<HTMLSpanElement>(null);
  const prevIndex = useRef<number | null>(null);

  const [left, right] = [NAV_ITEMS.slice(0, 2), NAV_ITEMS.slice(2)];
  const activeIndex = NAV_ITEMS.findIndex((i) => isActive(pathname, i.href));

  useGSAP(
    () => {
      const blob = blobRef.current;
      if (!blob) return;
      if (activeIndex < 0) {
        gsap.set(blob, { autoAlpha: 0 });
        return;
      }
      // The light is one slot wide, so it moves in its own widths and stays right when the screen turns.
      const xPercent = slotOf(activeIndex) * 100;
      const mm = gsap.matchMedia();
      const moved = prevIndex.current !== null && prevIndex.current !== activeIndex;
      prevIndex.current = activeIndex;
      mm.add(MOTION_OK, () => {
        if (!moved) {
          gsap.set(blob, { xPercent, autoAlpha: 1 });
          return;
        }
        gsap
          .timeline()
          .to(blob, { autoAlpha: 1, duration: 0.1 }, 0)
          .to(blob, { xPercent, duration: 0.45, ease: "power3.out" }, 0)
          .to(blob, { scaleX: 1.35, scaleY: 0.85, duration: 0.18, ease: "power2.out" }, 0)
          .to(blob, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" }, 0.18);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set(blob, { xPercent, autoAlpha: 1 }));
    },
    { dependencies: [activeIndex], scope: navRef },
  );

  // A contact statement has its own "On credit / Gave money / Got money" bar in this spot.
  if (/^\/ledger\/[^/]+/.test(pathname)) return null;

  const tab = (item: (typeof NAV_ITEMS)[number]) => {
    const index = NAV_ITEMS.indexOf(item);
    const active = index === activeIndex;
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] leading-none font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        <Icon className="size-[22px]" strokeWidth={2} aria-hidden />
        {item.label}
      </Link>
    );
  };

  return (
    <nav ref={navRef} aria-label="Main" className="dock fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="relative mx-auto flex h-16 max-w-md items-center">
        <span
          ref={blobRef}
          aria-hidden
          className="invisible absolute inset-y-1 left-0 w-1/5 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)]"
        />
        {left.map(tab)}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => open()}
            aria-label="Add entry"
            className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-gradient glow-brand transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus className="size-6" strokeWidth={2.4} aria-hidden />
          </button>
        </div>
        {right.map(tab)}
      </div>
    </nav>
  );
}
