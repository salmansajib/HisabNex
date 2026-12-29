"use client";

import { useLayoutEffect, useRef } from "react";

import { MOTION_OK } from "./motion-ok";

/** Where `el` sits inside `group`. Unlike getBoundingClientRect, a dialog that is still zooming in doesn't change it. */
function place(el: HTMLElement, group: HTMLElement) {
  let [x, y] = [0, 0];
  let node: HTMLElement | null = el;
  while (node && node !== group) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, width: el.offsetWidth };
}

/**
 * Slides a selection marker from the old choice to the new one. Put the ref on the group
 * (`relative`), and a `data-marker` element (`absolute origin-top-left`) in the selected item only.
 *
 * The marker is really at its new place at once; the slide only plays the move as a transform.
 * So it needs no measuring before the first paint or when the window changes size.
 */
export function useGlide<T extends HTMLElement>(selected: unknown) {
  const group = useRef<T>(null);
  const last = useRef<ReturnType<typeof place> | null>(null);

  useLayoutEffect(() => {
    const marker = group.current?.querySelector<HTMLElement>("[data-marker]");
    // Not on screen, such as the dock on a contact's page on a phone.
    if (!group.current || !marker?.offsetParent) {
      last.current = null;
      return;
    }
    const now = place(marker, group.current);
    const from = last.current;
    last.current = now;
    if (!from || (from.x === now.x && from.y === now.y)) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    marker.animate(
      [{ transform: `translate(${from.x - now.x}px, ${from.y - now.y}px) scaleX(${from.width / now.width})` }, { transform: "none" }],
      { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [selected]);

  return group;
}
