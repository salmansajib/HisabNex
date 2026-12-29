"use client";

import { useRef } from "react";

import { CountUp } from "@/components/motion/count-up";
import { gsap, useGSAP } from "@/components/motion/gsap";
import { MOTION_OK } from "@/components/motion/motion-ok";
import { paidBack, splitMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const SIZE = 264;
const MID = SIZE / 2;
const R = 118;
const THICKNESS = 15;
/** Three quarters of a circle, open at the bottom. */
const SWEEP = 270;
const TICKS = 45;
/** Seconds the dial takes to fill. */
const FILL = 1.4;

/** Rounded, so the server and every browser write the same number. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** The point `share` (0 to 1) of the way along the dial, at `radius` from its middle. */
function at(share: number, radius: number) {
  const angle = ((135 + share * SWEEP) * Math.PI) / 180;
  return { x: round2(MID + radius * Math.cos(angle)), y: round2(MID + radius * Math.sin(angle)) };
}

function arc(share: number) {
  const from = at(0, R);
  const to = at(share, R);
  return `M${from.x} ${from.y}A${R} ${R} 0 ${share * SWEEP > 180 ? 1 : 0} 1 ${to.x} ${to.y}`;
}

const tickClass = (i: number, share: number) => (share > 0 && i / TICKS <= share ? "stroke-mark" : "stroke-line-strong/50");

/**
 * A contact's balance inside a dial. The lit part is how much of everything given or
 * borrowed has been paid back, so a settled contact has a full dial. It fills up when the
 * page opens, and moves on from where it is when a new entry changes it. The server and
 * reduced motion get the final position.
 */
export function BalanceDial({ balance, gave, got, label }: { balance: number; gave: number; got: number; label: string }) {
  const { share, percent } = paidBack(balance, gave, got);
  const knob = at(share, R);
  const length = splitMoney(Math.abs(balance)).whole.length;
  const dial = useRef<SVGSVGElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  /** Where the dial is drawn right now. */
  const drawn = useRef({ share: 0 });

  useGSAP(
    () => {
      const now = drawn.current;
      const draw = (s: number, text: string) => {
        const end = at(s, R);
        dial.current?.querySelector("[data-arc]")?.setAttribute("d", arc(s));
        dial.current?.querySelector("[data-knob]")?.setAttribute("cx", String(end.x));
        dial.current?.querySelector("[data-knob]")?.setAttribute("cy", String(end.y));
        dial.current?.querySelectorAll("[data-tick]").forEach((tick, i) => tick.setAttribute("class", tickClass(i, s)));
        if (percentRef.current) percentRef.current.textContent = text;
      };
      const finish = () => draw(share, percent);
      const step = () => draw(now.share, `${Math.round(now.share * 100)}%`);

      // A new entry can arrive while the dial is still filling.
      gsap.killTweensOf(now);
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        step();
        const fill = gsap.to(now, { share, duration: FILL, ease: "power2.out", onUpdate: step, onComplete: finish });
        return () => {
          fill.kill();
          finish();
        };
      });
      return () => {
        mm.revert();
        // Next keeps a page you leave, so start empty again when you come back to it.
        now.share = 0;
      };
    },
    { dependencies: [share, percent] },
  );

  const tone = balance === 0 ? "text-muted-foreground" : balance > 0 ? "text-get" : "text-give";

  return (
    <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: SIZE }}>
      <svg ref={dial} aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="dial-arc" gradientUnits="userSpaceOnUse" x1="0" y1={SIZE} x2={SIZE} y2="0">
            <stop offset="0" style={{ stopColor: "var(--lit)", stopOpacity: 0.35 }} />
            <stop offset="0.5" style={{ stopColor: "var(--lit)" }} />
          </linearGradient>
        </defs>
        {/* Light themes put it on a card, because the top of the page has a strong color. */}
        <circle cx={MID} cy={MID} r={MID} className="fill-(--dial-face)" />
        <path d={arc(1)} fill="none" className="stroke-sunken" strokeWidth={THICKNESS} strokeLinecap="round" />
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const a = at(i / TICKS, R - 14);
          const b = at(i / TICKS, R - 20);
          return (
            <line
              key={i}
              data-tick
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              strokeWidth={1.5}
              strokeLinecap="round"
              className={tickClass(i, share)}
            />
          );
        })}
        {share > 0 && (
          <path
            data-arc
            d={arc(share)}
            fill="none"
            stroke="url(#dial-arc)"
            strokeWidth={THICKNESS}
            strokeLinecap="round"
            style={{ filter: "var(--chart-glow)" }}
          />
        )}
        <circle data-knob cx={knob.x} cy={knob.y} r={10} className="fill-foreground stroke-mark" strokeWidth={3} />
      </svg>

      <div className="hero-card absolute inset-[15%] flex flex-col items-center justify-center gap-0.5 rounded-full px-3 text-center">
        <span className={cn("text-[13px] font-semibold", tone)}>{label}</span>
        <CountUp
          value={Math.abs(balance)}
          duration={FILL}
          className={cn(
            "tabular leading-tight font-extrabold tracking-tight",
            length <= 6 ? "text-[32px]" : length <= 9 ? "text-[25px]" : "text-lg",
          )}
        />
      </div>

      {gave + got > 0 && (
        <span className="absolute bottom-[3%] left-1/2 -translate-x-1/2 rounded-full border border-(--glass-line) bg-card px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
          <span ref={percentRef} className="tabular text-primary">{percent}</span> paid back
        </span>
      )}
    </div>
  );
}
