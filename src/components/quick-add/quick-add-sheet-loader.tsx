"use client";

import { useEffect, useState, type ComponentType } from "react";
import { toast } from "sonner";

import { useQuickAdd } from "./quick-add-context";

const loadSheet = () => import("./quick-add-sheet").then((m) => m.QuickAddSheet);

/**
 * Loads the quick-add sheet after the page, not with it: its form, calendar and drawer are a
 * large share of the app's code and nobody needs them to read a page. It is fetched as soon as
 * the page has loaded, so it is ready before the first tap and still opens offline after that.
 */
export function QuickAddSheetLoader() {
  const { isOpen, setOpen } = useQuickAdd();
  const [Sheet, setSheet] = useState<ComponentType | null>(null);

  // Ahead of time. A failure here is quiet: opening the sheet tries again.
  useEffect(() => {
    let timer: number | undefined;
    const start = () => {
      timer = window.setTimeout(() => loadSheet().then((S) => setSheet(() => S), () => {}), 1000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, []);

  // Opened before it was ready.
  useEffect(() => {
    if (!isOpen || Sheet) return;
    loadSheet().then(
      (S) => setSheet(() => S),
      () => {
        setOpen(false);
        toast.error("Couldn’t open the form. Check your connection and try again.");
      },
    );
  }, [isOpen, Sheet, setOpen]);

  return Sheet && <Sheet />;
}
