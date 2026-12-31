"use client";

import { useMemo, useSyncExternalStore } from "react";

import { MOTION_OK } from "@/components/motion/motion-ok";
import { DEVICE_DARK, findTheme, readThemeChoice, THEME_KEYS, themeOf, type ThemeChoice, type ThemeId } from "@/lib/themes";

/** `data-theme` on <html> is the only place that knows the theme on screen, so everything else watches it. */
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

/** A choice can change without changing the theme on screen, so its watchers are told directly. */
const watchers = new Set<() => void>();

function watchChoice(onChange: () => void) {
  const stopWatchingTheme = watchTheme(onChange);
  watchers.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    stopWatchingTheme();
    watchers.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function savedChoice() {
  try {
    return readThemeChoice((key) => localStorage.getItem(key));
  } catch {
    // Storage is blocked: all that is known is the theme on screen.
    return readThemeChoice((key) => (key === THEME_KEYS.theme ? (document.documentElement.dataset.theme ?? null) : null));
  }
}

/** Light, dark or auto, and the favorite theme for each. Undefined until hydration. */
export function useThemeChoice(): ThemeChoice | undefined {
  // As text, because React compares snapshots by identity.
  const saved = useSyncExternalStore(
    watchChoice,
    () => JSON.stringify(savedChoice()),
    () => undefined,
  );
  return useMemo(() => (saved ? JSON.parse(saved) : undefined), [saved]);
}

function applyTheme(id: ThemeId) {
  const theme = findTheme(id);
  document.documentElement.classList.toggle("dark", theme.tone === "dark");
  document.documentElement.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.page);
}

/** Saves the choice on this device and fades to its theme, where the browser can and the user allows motion. */
function choose(choice: ThemeChoice) {
  const id = themeOf(choice, window.matchMedia(DEVICE_DARK).matches);
  try {
    localStorage.setItem(THEME_KEYS.light, choice.light);
    localStorage.setItem(THEME_KEYS.dark, choice.dark);
    localStorage.setItem(THEME_KEYS.theme, id);
    if (choice.mode === "auto") localStorage.setItem(THEME_KEYS.auto, "on");
    else localStorage.removeItem(THEME_KEYS.auto);
  } catch {
    // Storage is blocked: the theme lasts until the page is reloaded.
  }
  const show = () => {
    applyTheme(id);
    watchers.forEach((tell) => tell());
  };
  const same = document.documentElement.dataset.theme === id;
  if (same || !document.startViewTransition || !window.matchMedia(MOTION_OK).matches) return show();
  document.startViewTransition(show);
}

/** Light, dark or auto, with the favorites as they are. */
export const setMode = (mode: ThemeChoice["mode"]) => choose({ ...savedChoice(), mode });

/** Makes a theme the favorite for its tone. In Auto it shows only while the device is on that tone. */
export function setTheme(id: ThemeId) {
  const { tone } = findTheme(id);
  const choice = savedChoice();
  choose({ ...choice, [tone]: id, mode: choice.mode === "auto" ? "auto" : tone });
}
