"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { isActive, NAV_ITEMS } from "./nav";

/** Floating tab bar (mobile) with a raised add button. The light behind the active tab moves like a droplet. */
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
      const target = navRef.current?.querySelector<HTMLElement>(`[data-tab="${activeIndex}"]`);
      if (!blob || !target) {
        gsap.set(blob, { autoAlpha: 0 });
        return;
      }
      const x = target.offsetLeft;
      gsap.set(blob, { width: target.offsetWidth });
      const mm = gsap.matchMedia();
      const moved = prevIndex.current !== null && prevIndex.current !== activeIndex;
      prevIndex.current = activeIndex;
      mm.add(MOTION_OK, () => {
        if (!moved) {
          gsap.set(blob, { x, autoAlpha: 1 });
          return;
        }
        gsap
          .timeline()
          .to(blob, { autoAlpha: 1, duration: 0.1 }, 0)
          .to(blob, { x, duration: 0.45, ease: "power3.out" }, 0)
          .to(blob, { scaleX: 1.35, scaleY: 0.85, duration: 0.18, ease: "power2.out" }, 0)
          .to(blob, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" }, 0.18);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set(blob, { x, autoAlpha: 1 }));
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
        data-tab={index}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative z-10 flex h-14 w-[62px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        <Icon className="size-[22px]" strokeWidth={2} aria-hidden />
        {item.label}
      </Link>
    );
  };

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="glass-float fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 mx-auto flex h-[68px] w-[min(350px,calc(100%-2.5rem))] items-center justify-between rounded-[26px] p-1.5 md:hidden"
    >
      <span
        ref={blobRef}
        aria-hidden
        className="invisible absolute top-[5px] left-0 h-14 w-[62px] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_26%,transparent),transparent)]"
      />
      {left.map(tab)}
      <button
        type="button"
        onClick={() => open()}
        aria-label="Add entry"
        className="relative z-10 flex size-[60px] shrink-0 -translate-y-3 items-center justify-center rounded-full bg-brand-gradient glow-brand transition-transform active:scale-95"
      >
        <Plus className="size-6" strokeWidth={2.4} aria-hidden />
      </button>
      {right.map(tab)}
    </nav>
  );
}
