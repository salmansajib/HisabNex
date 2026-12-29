"use client";

import { useSyncExternalStore } from "react";

import { MOTION_OK } from "@/components/motion/motion-ok";
import { findTheme, THEME_KEY } from "@/lib/themes";

/** `data-theme` on <html> is the only place that knows the current theme, so everything else watches it. */
function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** The theme on screen. Undefined until hydration: the server can't know it. */
export const useCurrentTheme = () =>
  useSyncExternalStore(
    watchTheme,
    () => findTheme(document.documentElement.dataset.theme),
    () => undefined,
  );

function applyTheme(id: string) {
  const theme = findTheme(id);
  document.documentElement.classList.toggle("dark", theme.tone === "dark");
  document.documentElement.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.page);
}

/** Saves the theme on this device and fades to it, where the browser can and the user allows motion. */
export function setTheme(id: string) {
  try {
    localStorage.setItem(THEME_KEY, id);
  } catch {
    // Storage is blocked: the theme lasts until the page is reloaded.
  }
  if (!document.startViewTransition || !window.matchMedia(MOTION_OK).matches) return applyTheme(id);
  document.startViewTransition(() => applyTheme(id));
}
