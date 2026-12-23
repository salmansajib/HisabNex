"use client";

import { useEffect, useState } from "react";

const GAP = 12;

const isTextField = (el: Element | null): el is HTMLElement =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && !["button", "checkbox", "color", "date", "radio", "range", "submit"].includes(el.type));

/** Scrolls the sheet (never the page) so the field being typed in is in view. */
function keepInView(sheet: HTMLElement) {
  const field = document.activeElement;
  if (!isTextField(field) || !sheet.contains(field)) return;

  let scroller = field.parentElement;
  while (scroller && scroller !== sheet && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement;
  }
  if (!scroller) return;

  const view = scroller.getBoundingClientRect();
  // Show the whole small form around the field, buttons included, when it fits.
  const group = field.closest<HTMLElement>("[data-keyboard-group]");
  const fits = group && group.offsetHeight + GAP * 2 <= view.height;
  const box = (fits ? group : (field.closest("label") ?? field)).getBoundingClientRect();

  if (box.bottom + GAP > view.bottom) scroller.scrollTop += box.bottom + GAP - view.bottom;
  else if (box.top - GAP < view.top) scroller.scrollTop -= view.top + GAP - box.top;
}

/**
 * Keeps a bottom sheet clear of the on-screen keyboard. Phones lay the keyboard over
 * the page without resizing it, so only `visualViewport` knows the space that is left.
 * Pass the returned ref to the sheet; it gets two CSS variables:
 *   --keyboard-inset   how far the sheet's bottom has to move up
 *   --visible-height   the height still visible above the keyboard
 */
export function useKeyboardAware<T extends HTMLElement>() {
  // State, not a ref: the sheet mounts in a portal after the first render.
  const [sheet, setSheet] = useState<T | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!sheet || !viewport) return;

    const update = () => {
      // Pinch zoom shrinks the visual viewport too, but that isn't a keyboard.
      const zoomed = viewport.scale > 1.01;
      const inset = zoomed ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      sheet.style.setProperty("--keyboard-inset", `${Math.round(inset)}px`);
      if (zoomed) sheet.style.removeProperty("--visible-height");
      else sheet.style.setProperty("--visible-height", `${Math.round(viewport.height)}px`);
    };
    const onResize = () => {
      update();
      keepInView(sheet);
    };
    // Moving between fields while the keyboard is already up doesn't resize anything.
    const onFocus = () => requestAnimationFrame(() => keepInView(sheet));

    onResize();
    viewport.addEventListener("resize", onResize);
    viewport.addEventListener("scroll", update);
    sheet.addEventListener("focusin", onFocus);
    return () => {
      viewport.removeEventListener("resize", onResize);
      viewport.removeEventListener("scroll", update);
      sheet.removeEventListener("focusin", onFocus);
    };
  }, [sheet]);

  return setSheet;
}
