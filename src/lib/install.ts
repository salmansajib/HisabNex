"use client";

import { useSyncExternalStore } from "react";

/** Chrome's and Edge's install event. Not in TypeScript's DOM types; Safari and Firefox don't have it. */
type InstallPromptEvent = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * - `installed`: running from the home screen, or just installed
 * - `prompt`: the browser can show its install dialog
 * - `ios`: only by hand, from the Share menu
 * - `manual`: any other browser; the option is in its menu, if it has one
 */
export type InstallState = "installed" | "prompt" | "ios" | "manual";

let promptEvent: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** The browser offers its prompt once, soon after loading, so this has to run on every page. */
export function listenForInstall() {
  const onPrompt = (event: Event) => {
    event.preventDefault(); // No automatic banner: the button is in Settings.
    promptEvent = event as InstallPromptEvent;
    notify();
  };
  const onInstalled = () => {
    promptEvent = null;
    installed = true;
    notify();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export async function showInstallPrompt() {
  const event = promptEvent;
  if (!event) return;
  // Each event works once. If they say no, the browser may send another later.
  promptEvent = null;
  await event.prompt();
  notify();
}

function getState(): InstallState {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "installed";
  if (promptEvent) return "prompt";
  // iPads say they are Macs, but no Mac has a touch screen.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "manual";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How this device can install the app. `null` on the server, which can't know. */
export function useInstallState(): InstallState | null {
  return useSyncExternalStore<InstallState | null>(subscribe, getState, () => null);
}
