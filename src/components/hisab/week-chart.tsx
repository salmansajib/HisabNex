"use client";

import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { formatDayLabel, formatMoney, formatShare } from "@/lib/format";
import { useGlide } from "@/components/motion/use-glide";
import { cn } from "@/lib/utils";

export type SpendDay = {
  /** "YYYY-MM-DD" */
  date: string;
  /** Under the line, e.g. "Tue". */
  day: string;
  total: number;
  /** How many expenses make up the total. */
  count: number;
};

/** Sideways movement before a touch counts as a slide and not a tap, in pixels. */
const SLIDE = 8;

/** How the light moves to another day. The same time as the pill under it (`useGlide`). */
const GLIDE = "transition-transform duration-[380ms] ease-glide";

const countLabel = (n: number) => `${n} ${n === 1 ? "expense" : "expenses"}`;

/** Rounded, so the server and every browser write the same number. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Spending per day as a glowing line. The highest day is lit until you point at another one.
 * A tap or click keeps a day lit and offers a link to its expenses; sliding a finger
 * sideways moves through the days. Arrow keys, Enter and Escape do the same.
 */
export function WeekChart({
  days,
  today,
  previousTotal,
}: {
  days: SpendDay[];
  today: string;
  /** Spending in the seven days before these. */
  previousTotal: number;
}) {
  const id = useId();
  const [pointed, setPointed] = useState<string | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  /** The day the Tab key lands on; the arrow keys reach the others. */
  const [tabStop, setTabStop] = useState<string | null>(null);
  const touch = useRef({ x: 0, slid: false });

  const total = days.reduce((s, d) => s + d.total, 0);
  const max = Math.max(...days.map((d) => d.total));
  const peak = days.find((d) => d.total === max && max > 0);

  const find = (date: string | null) => days.find((d) => d.date === date);
  const chosen = find(kept);
  const active = find(pointed) ?? chosen;
  const lit = active ?? peak;
  const stop = find(tabStop) ?? chosen ?? peak;
  const group = useGlide<HTMLDivElement>(lit?.date);

  const describe = (d: SpendDay) =>
    `${formatDayLabel(d.date, today)} · ${d.total > 0 ? `${formatShare(d.total / total)} of the week` : "Nothing spent"}`;

  const clear = () => {
    setPointed(null);
    setKept(null);
  };

  const dayAt = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * days.length);
    return days[Math.min(Math.max(i, 0), days.length - 1)].date;
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse") return setPointed(dayAt(e));
    if (!e.buttons) return;
    if (Math.abs(e.clientX - touch.current.x) > SLIDE) touch.current.slid = true;
    if (touch.current.slid) setKept(dayAt(e));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    touch.current.slid = false;
    if (e.key === "Escape") return clear();
    const buttons = [...e.currentTarget.querySelectorAll("button")];
    const i = buttons.findIndex((b) => b === e.target);
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons[to]?.focus();
  };

  // Percentages of the plot. Each day sits in the middle of its column.
  const points = days.map((d, i) => ({
    x: round2(((i + 0.5) / days.length) * 100),
    y: round2(96 - (max > 0 ? d.total / max : 0) * 92),
  }));
  // Each curve leaves and arrives level, so the line never dips below zero between days.
  const line =
    `M0 ${points[0].y}` +
    points
      .map((p, i) => {
        if (i === 0) return `L${p.x} ${p.y}`;
        const prev = points[i - 1];
        const mid = round2((prev.x + p.x) / 2);
        return `C${mid} ${prev.y} ${mid} ${p.y} ${p.x} ${p.y}`;
      })
      .join("") +
    `L100 ${points[points.length - 1].y}`;
  const litIndex = days.findIndex((d) => d === lit);
  const litPoint = points[litIndex];

  const change = previousTotal > 0 ? (total - previousTotal) / previousTotal : null;
  const Trend = change !== null && change > 0 ? ArrowUp : ArrowDown;

  /** The line itself. Drawn under the days, which take the pointer and the keys. */
  const plot = (
    // Room at the top for the amount, and at the bottom for the names of the days.
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-10 bottom-11 [container-type:size]">
      {[0, 50, 100].map((top) => (
        <span key={top} className="absolute inset-x-0 h-px bg-border/60" style={{ top: `${top}%` }} />
      ))}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="draw absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-fill`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
            <stop offset="0" style={{ stopColor: "var(--lit)", stopOpacity: 0.38 }} />
            <stop offset="1" style={{ stopColor: "var(--lit)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={`${line}L100 100L0 100Z`} fill={`url(#${id}-fill)`} />
        <path
          d={line}
          fill="none"
          className="stroke-mark"
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ filter: "var(--chart-glow)" }}
        />
      </svg>
      {/* Not in the SVG: it stretches, which would squash the dot. Placed by transform, so it glides
          to another day without laying out the page. cqw and cqh are percentages of the plot. */}
      {lit && litPoint && (
        <>
          <span className="appear absolute inset-x-0 top-0 -bottom-2 overflow-hidden">
            <span
              className={cn("absolute top-0 left-0 h-full w-0 border-l border-dashed border-mark/60", GLIDE)}
              style={{ transform: `translate(${litPoint.x}cqw, ${litPoint.y}cqh)` }}
            />
          </span>
          <span
            className={cn("appear absolute top-0 left-0 size-4 rounded-full border-[3px] border-foreground bg-(--lit)", GLIDE)}
            style={{ transform: `translate(calc(${litPoint.x}cqw - 50%), calc(${litPoint.y}cqh - 50%))`, filter: "var(--chart-glow)" }}
          />
          {/* Centered over the day; the first and last lean inward to stay on the card. */}
          <span
            className={cn(
              "appear tabular absolute top-0 left-0 h-7 rounded-full bg-foreground px-2.5 text-xs leading-7 font-bold whitespace-nowrap text-background",
              GLIDE,
            )}
            style={{
              transform: `translate(calc(${litPoint.x}cqw - ${litIndex === 0 ? 25 : litIndex === days.length - 1 ? 75 : 50}%), calc(${litPoint.y}cqh - 42px))`,
            }}
          >
            {formatMoney(lit.total)}
          </span>
        </>
      )}
    </div>
  );

  const dayName = (d: SpendDay) => (
    <span
      className={cn(
        "relative flex h-7 max-w-full items-center rounded-full px-2 text-[11px] font-semibold transition-colors",
        d === lit ? "text-on-gradient" : "text-muted-foreground",
      )}
    >
      {d === lit && (
        <span data-marker className="absolute inset-0 origin-top-left rounded-full bg-brand-gradient glow-brand" />
      )}
      <span className="z-10">{d.day}</span>
    </span>
  );

  return (
    <div className="relative flex flex-1 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="tabular text-2xl font-extrabold tracking-tight">{formatMoney(total)}</span>
        {active || change === null ? (
          <span className="flex min-h-7 items-center text-xs text-muted-foreground">
            {active ? describe(active) : peak ? `Highest on ${peak.day}` : "No spending in the last 7 days"}
          </span>
        ) : (
          <span className="flex min-h-7 items-center gap-1 self-start rounded-full bg-sunken px-2.5 text-xs font-medium">
            <Trend className="size-3.5 text-primary" strokeWidth={2.6} aria-hidden />
            <span>
              <b className="tabular font-bold text-primary">{formatShare(Math.abs(change))}</b>{" "}
              {change > 0 ? "more" : "less"} than the week before
            </span>
          </span>
        )}
      </div>

      {!peak ? (
        <div role="img" aria-label="No spending in the last 7 days" className="relative mt-auto flex h-52">
          {plot}
          {days.map((d) => (
            <span key={d.date} className="flex min-w-0 flex-1 items-end justify-center">
              {dayName(d)}
            </span>
          ))}
        </div>
      ) : (
        // Sideways slides are ours; up and down still scrolls the page.
        <div
          ref={group}
          role="group"
          aria-label={`Spending by day over the last 7 days, highest on ${peak.day}`}
          className="relative isolate mt-auto flex h-52 touch-pan-y select-none"
          onPointerDown={(e) => {
            touch.current = { x: e.clientX, slid: false };
            if (e.pointerType === "mouse") setPointed(dayAt(e));
          }}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setPointed(null)}
          onKeyDown={onKeyDown}
        >
          {plot}
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              tabIndex={d === stop ? 0 : -1}
              aria-pressed={d === chosen}
              aria-label={`${formatDayLabel(d.date, today)}, ${d.count ? `${formatMoney(d.total)}, ${countLabel(d.count)}` : "nothing spent"}`}
              onClick={() => {
                // The click that ends a slide would undo it.
                if (touch.current.slid) return;
                setKept(d === chosen ? null : d.date);
              }}
              onFocus={(e) => {
                setTabStop(d.date);
                if (e.currentTarget.matches(":focus-visible")) setPointed(d.date);
              }}
              onBlur={() => setPointed(null)}
              className="relative flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
            >
              {dayName(d)}
            </button>
          ))}
        </div>
      )}

      {/* After the days, so the Tab key goes from a chosen day to its link. */}
      {chosen && chosen.count > 0 && (
        <Link
          href={`/expenses?date=${chosen.date}`}
          className="absolute top-0 right-0 flex h-8 animate-in fade-in-0 items-center gap-0.5 text-[13px] font-semibold text-primary underline-offset-4 hover:underline"
        >
          {/* Named, because the line beside it can be about another day you point at. */}
          {chosen.day} · {countLabel(chosen.count)}
          <ChevronRight className="size-3.5" strokeWidth={2.4} aria-hidden />
        </Link>
      )}
      <span role="status" className="sr-only">
        {chosen && `${describe(chosen)}, ${formatMoney(chosen.total)}`}
      </span>
    </div>
  );
}
