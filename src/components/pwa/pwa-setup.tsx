"use client";

import { useEffect } from "react";

import { listenForInstall } from "@/lib/install";

/** Registers the service worker (`src/sw/sw.ts`, built to `/sw.js`) and catches the browser's install prompt. */
export function PwaSetup() {
  useEffect(() => listenForInstall(), []);

  useEffect(() => {
    // Production only, so it never gets in the way of `next dev`.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("Service worker registration failed", error));
  }, []);

  return null;
}
