"use client";

import { useSyncExternalStore } from "react";

let justInstalled = false;
const listeners = new Set<() => void>();

/** Runs on every page, so the card in Settings knows when the app was installed from elsewhere, such as the address bar. */
export function listenForInstall() {
  const onInstalled = () => {
    window.installOffer = null;
    justInstalled = true;
    listeners.forEach((listener) => listener());
  };
  window.addEventListener("appinstalled", onInstalled);
  return () => window.removeEventListener("appinstalled", onInstalled);
}

/** Opens the browser's install dialog. False if it has none to open, so the person needs the steps instead. */
export async function showInstallDialog(): Promise<boolean> {
  const offer = window.installOffer;
  if (!offer) return false;
  // Each offer works once. If they say no, the browser may make another later.
  window.installOffer = null;
  try {
    await offer.prompt();
    return true;
  } catch {
    return false;
  }
}

function isInstalled() {
  return (
    justInstalled ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether this is the installed app, or it was installed just now. `null` on the server, which can't know. */
export function useInstalled(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, isInstalled, () => null);
}
