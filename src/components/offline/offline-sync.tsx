"use client";

import { useRouter } from "next/navigation";
import { useOffline } from "next/offline";
import { useEffect, useRef } from "react";

import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { clearCopy } from "@/lib/offline/db";
import { changed, useOfflineState } from "@/lib/offline/store";
import { onSync, setSession, sync } from "@/lib/offline/sync";
import { appLink, useNotice } from "./offline-app-link";

/** A tap this recent may still be waiting for the connection. */
const JUST_TAPPED_MS = 10_000;

/** Keeps this device's copy up to date and sends entries that are waiting. On every signed-in page. */
export function OfflineSync({ userId, keep }: { userId: string; keep: boolean }) {
  const router = useRouter();
  const isOffline = useOffline();
  const { copy } = useOfflineState();
  const { options } = useQuickAdd();

  // `options` is new whenever the server has sent the user's data again, such as after an edit.
  useEffect(() => {
    setSession({ userId, keep });
    void sync();
  }, [userId, keep, options]);

  useEffect(() => {
    // Signed in without "Keep me signed in": a copy from before may not stay.
    if (!keep) clearCopy().then(changed, () => {});
    // An installed app may keep its data when the device runs low on space. In a tab, Firefox would ask.
    else if (window.matchMedia("(display-mode: standalone)").matches) void navigator.storage?.persist?.();
  }, [keep]);

  // The page still shows the figures from before the entries were sent.
  useEffect(() => onSync((_, sent) => sent > 0 && router.refresh()), [router]);

  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && void sync();
    const onOnline = () => void sync();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Online after all, so it was only the save that didn't get through.
  useNotice("It will sync by itself in a moment.");

  // The connection dropped while a page was open: links load in full, so the service worker
  // answers with the offline app. A normal link would wait for the connection.
  const hasCopy = keep && copy !== null;
  const tapped = useRef({ href: "", at: 0 });
  useEffect(() => {
    if (!hasCopy) return;
    const canOpen = () => Boolean(navigator.serviceWorker?.controller);
    // Next.js can learn that it is offline from the very link that was tapped. That one is stuck.
    if (isOffline && Date.now() - tapped.current.at < JUST_TAPPED_MS && canOpen()) window.location.assign(tapped.current.href);
    const onClick = (event: MouseEvent) => {
      const href = appLink(event);
      if (!href) return;
      if (!isOffline) {
        tapped.current = { href, at: Date.now() };
      } else if (canOpen()) {
        event.preventDefault();
        window.location.assign(href);
      }
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [isOffline, hasCopy]);

  return null;
}
