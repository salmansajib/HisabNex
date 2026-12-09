"use client";

import { useRef } from "react";

import { gsap, MOTION_OK, useGSAP } from "./gsap";

/**
 * Fades and lifts its `[data-reveal]` descendants in, one after another.
 * Content is fully visible without JS and with reduced motion.
 */
export function Reveal({
  children,
  className,
  stagger = 0.06,
  as: Tag = "div",
  deps = [],
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  as?: "div" | "section" | "ul";
  deps?: unknown[];
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from("[data-reveal]", {
          y: 14,
          autoAlpha: 0,
          duration: 0.55,
          ease: "power3.out",
          stagger,
          clearProps: "transform,opacity,visibility",
        });
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: deps },
  );

  const Comp = Tag as React.ElementType;
  return (
    <Comp ref={ref} className={className}>
      {children}
    </Comp>
  );
}
