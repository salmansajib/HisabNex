"use client";

import { useEffect } from "react";

import { SESSION_ENDED } from "@/lib/auth/paths";

/** A minute past the database's one hour, so the session has ended there too. */
const IDLE_MS = 61 * 60 * 1000;
const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Clears the screen of a page left open: without this, balances would stay visible
 * until the next click, even though the session has ended. The server decides; this
 * only opens the address that checks. Used when "Keep me signed in" is off.
 */
export function IdleWatch() {
  useEffect(() => {
    let last = Date.now();
    const active = () => {
      if (Date.now() - last < IDLE_MS) last = Date.now();
    };
    // Timers stop while a laptop sleeps, so also look when the page is shown again.
    const check = () => {
      if (Date.now() - last < IDLE_MS || !navigator.onLine) return;
      last = Date.now();
      window.location.assign(SESSION_ENDED);
    };

    const timer = window.setInterval(check, 30_000);
    ACTIVITY.forEach((type) => window.addEventListener(type, active, { passive: true }));
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearInterval(timer);
      ACTIVITY.forEach((type) => window.removeEventListener(type, active));
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, []);

  return null;
}
