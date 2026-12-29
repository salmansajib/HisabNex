"use client";

import { useRef } from "react";

import { splitMoney } from "@/lib/format";
import { gsap, useGSAP } from "./gsap";
import { MOTION_OK } from "./motion-ok";

/** A hero amount with dimmed decimals that counts up from 0 on mount. Renders the final value on the server and for reduced motion. */
export function CountUp({ value, className, duration = 1.1 }: { value: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const finish = () => {
        el.textContent = splitMoney(value).whole;
      };
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const counter = { v: 0 };
        const count = gsap.to(counter, {
          v: value,
          duration,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = splitMoney(Math.trunc(counter.v)).whole;
          },
          onComplete: finish,
        });
        // Undoing the count would leave a 0 on screen.
        return () => {
          count.kill();
          finish();
        };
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
