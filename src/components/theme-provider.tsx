"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { useEffect } from "react";

import { findTheme, THEME_IDS } from "@/lib/themes";

/** Matches the device (Mist or Nightfall) until the user picks a theme. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      themes={THEME_IDS}
      defaultTheme="system"
      enableSystem
      // globals.css sets color-scheme for each theme.
      enableColorScheme={false}
      disableTransitionOnChange
    >
      <BrowserBarColor />
      {children}
    </NextThemesProvider>
  );
}

/** Keeps the phone's browser bar the same color as the page. */
function BrowserBarColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const { page } = findTheme(resolvedTheme);
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", page));
  }, [resolvedTheme]);
  return null;
}
