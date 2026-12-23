"use client";

import { useRef } from "react";

import { splitMoney } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

/** A hero amount with dimmed decimals that counts up from 0 on mount. Renders the final value on the server and for reduced motion. */
export function CountUp({ value, className, duration = 1.1 }: { value: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const counter = { v: 0 };
        gsap.to(counter, {
          v: value,
          duration,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = splitMoney(Math.trunc(counter.v)).whole;
          },
          onComplete: () => {
            el.textContent = splitMoney(value).whole;
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [value] },
  );

  const { whole, fraction } = splitMoney(value);
  return (
    <span className={className}>
      <span ref={ref}>{whole}</span>
      <span className="opacity-55">{fraction}</span>
    </span>
  );
}
