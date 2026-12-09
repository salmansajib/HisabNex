"use client";

import { useRef } from "react";

import { formatMoney } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

/** Money that counts up from 0 on mount. Renders the final value on the server and for reduced motion. */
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
            el.textContent = formatMoney(Math.round(counter.v));
          },
          onComplete: () => {
            el.textContent = formatMoney(value);
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [value] },
  );

  return (
    <span ref={ref} className={className}>
      {formatMoney(value)}
    </span>
  );
}
