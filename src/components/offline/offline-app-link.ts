"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** The address of a plain click on a link inside the app, or null for anything else. */
export function appLink(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link || link.target || link.hasAttribute("download") || link.origin !== window.location.origin) return null;
  return link.pathname + link.search + link.hash;
}

const NOTICE = "hisabnex-notice";

/**
 * Opens the current page again. Without a connection the service worker answers with the
 * offline app. `notice` is shown once it is open (`useNotice`). False if there is no service worker to answer.
 */
export function reopen(notice?: string) {
  if (!navigator.serviceWorker?.controller) return false;
  if (notice) sessionStorage.setItem(NOTICE, notice);
  window.location.reload();
  return true;
}

/** Shows what `reopen()` left behind. */
export function useNotice(description: string) {
  useEffect(() => {
    const notice = sessionStorage.getItem(NOTICE);
    if (!notice) return;
    sessionStorage.removeItem(NOTICE);
    toast.success(notice, { description });
  }, [description]);
}
