"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Skip the refresh after a quick tab switch: each one reloads all of the user's data. */
const MIN_AWAY_MS = 30_000;

/** Fetches fresh data when the user comes back, so entries added on another device show up. */
export function RefreshOnReturn() {
  const router = useRouter();

  useEffect(() => {
    let hiddenAt: number | null = null;

    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt === null || !navigator.onLine) return;
      const away = Date.now() - hiddenAt;
      hiddenAt = null;
      if (away >= MIN_AWAY_MS) router.refresh();
    };

    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);

  return null;
}
