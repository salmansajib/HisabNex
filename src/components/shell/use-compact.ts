"use client";

import { useCallback, useEffect, useState } from "react";

/** How far to scroll down before the dock shrinks, and back up before it grows. Less is a shaky finger. */
const [DOWN, UP] = [24, 8];
/** This close to the top or the end of a page the dock is always full size. */
const EDGE = 24;
/** Pages that scroll less than this never shrink it. */
const SHORT = 160;

/**
 * True after scrolling down on the page at `pathname`, false again as soon as you scroll up,
 * reach either end or go to another page. `expand` brings the full size back at once.
 */
export function useCompact(pathname: string) {
  const [compactOn, setCompactOn] = useState<string | null>(null);

  useEffect(() => {
    let compact = false;
    // The highest point since it grew, or the lowest since it shrank.
    let turn = window.scrollY;
    const onScroll = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      // iPhones scroll past both ends and bounce back.
      const y = Math.min(Math.max(window.scrollY, 0), end);
      turn = compact ? Math.max(turn, y) : Math.min(turn, y);
      const next = end > SHORT && y > EDGE && y < end - EDGE && (compact ? turn - y < UP : y - turn > DOWN);
      if (next !== compact) turn = y;
      compact = next;
      setCompactOn(next ? pathname : null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const expand = useCallback(() => setCompactOn(null), []);
  return { compact: compactOn === pathname, expand };
}
