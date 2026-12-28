"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type MouseEvent } from "react";

import { formatMoney, formatShare } from "@/lib/format";
import { chartShade } from "@/lib/themes";
import { cn } from "@/lib/utils";

export type CategorySlice = { id: string; label: string; value: number };

const SIZE = 124;
const THICKNESS = 9;
const MID = SIZE / 2;
/** Leaves room for the highlighted slice, which is 4px thicker. */
const R = (SIZE - THICKNESS - 4) / 2;
const LENGTH = 2 * Math.PI * R;

/** Rows in the folded list. One more than this fits in place of "Show more", so it is simply shown. */
const FEW = 5;

/** Rounded, so the server and every browser write the same number. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Spending by category: a thin ring and its list, biggest first. Pointing at a slice or a
 * row lights up that category and shows its amount and share in the middle; a tap or click
 * keeps it lit until the next one. Pass `selected` and `onSelect` to use the tap yourself,
 * for example as a filter.
 */
export function CategoryRing({
  slices,
  title,
  total,
  label,
  empty,
  selected,
  onSelect,
}: {
  slices: CategorySlice[];
  /** Above the total in the middle, when nothing is lit. */
  title: string;
  total: number;
  /** Names the ring for screen readers. */
  label: string;
  /** Shown in place of the list when there is nothing in it. */
  empty?: string;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}) {
  const id = useId();
  const [pointed, setPointed] = useState<string | null>(null);
  const [kept, setKept] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const chosen = onSelect ? (selected ?? null) : kept;
  const lit = slices.find((s) => s.id === pointed) ?? slices.find((s) => s.id === chosen);

  const choose = (id: string) => (onSelect ?? setKept)(id === chosen ? null : id);

  const folds = slices.length > FEW + 1;
  const shown = folds && !open ? slices.slice(0, FEW) : slices;
  const hidden = slices.slice(FEW);

  // The gaps come off the whole ring first, so even a tiny slice keeps its true share.
  const gap = slices.length > 1 ? 3 : 0;
  const sum = slices.reduce((n, s) => n + s.value, 0);
  const lengths = slices.map((s) => (s.value / sum) * (LENGTH - gap * slices.length));
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((n, len) => n + len + gap, 0));

  /** The slice under the pointer. Worked out from the angle, so a thin ring is still easy to hit. */
  const sliceAt = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE - MID;
    const y = ((e.clientY - box.top) / box.height) * SIZE - MID;
    if (Math.abs(Math.hypot(x, y) - R) > 14) return undefined;
    // Clockwise from the top, where the first slice starts.
    const turn = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
    return slices[starts.findLastIndex((start) => start <= turn * LENGTH)];
  };

  /** `faded` is how visible the other slices stay while one is lit. Each copy is drawn in by its own mask. */
  const ring = (width: number, faded: number) => (
    <>
      <mask id={`${id}-${width}`} maskUnits="userSpaceOnUse" x={0} y={0} width={SIZE} height={SIZE}>
        <circle
          cx={MID}
          cy={MID}
          r={R}
          pathLength={1}
          strokeDasharray="1.02 1"
          transform={`rotate(-90 ${MID} ${MID})`}
          fill="none"
          stroke="white"
          strokeWidth={THICKNESS + 6}
          className="sweep"
        />
      </mask>
      <g mask={`url(#${id}-${width})`}>
        <g transform={`rotate(-90 ${MID} ${MID})`} fill="none">
          {slices.length === 0 && <circle cx={MID} cy={MID} r={R} strokeWidth={width} className="stroke-muted" />}
          {slices.map((s, i) => (
            <circle
              key={s.id}
              cx={MID}
              cy={MID}
              r={R}
              className="transition-[stroke,stroke-width,opacity] duration-200"
              style={{
                stroke: s === lit ? "var(--mark)" : chartShade(i),
                strokeWidth: s === lit ? width + 4 : width,
                opacity: lit && s !== lit ? faded : 1,
              }}
              strokeDasharray={`${round2(lengths[i])} ${round2(LENGTH)}`}
              strokeDashoffset={-round2(starts[i])}
            />
          ))}
        </g>
      </g>
    </>
  );

  return (
    <div
      className="flex flex-wrap items-center gap-5"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        setPointed(null);
        (onSelect ?? setKept)(null);
      }}
    >
      {/* Pointer only: the rows beside it do the same for keyboards and screen readers. */}
      <div
        className={cn("relative shrink-0", pointed && "cursor-pointer")}
        style={{ width: SIZE, height: SIZE }}
        onPointerMove={(e) => e.pointerType === "mouse" && setPointed(sliceAt(e)?.id ?? null)}
        onPointerLeave={() => setPointed(null)}
        onClick={(e) => {
          const slice = sliceAt(e);
          if (slice) choose(slice.id);
        }}
      >
        {/* The glow is a thinner copy underneath: a filter on the ring itself can roughen its edges. */}
        <svg
          aria-hidden
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="absolute inset-0 size-full overflow-visible"
          style={{ filter: "var(--chart-glow)" }}
        >
          {ring(THICKNESS - 3, 0)}
        </svg>
        <svg role="img" aria-label={label} viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full">
          {ring(THICKNESS, 0.35)}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="max-w-20 truncate text-[11px] font-semibold text-muted-foreground">{lit ? lit.label : title}</span>
          <span className="tabular text-[15px] font-bold tracking-tight">{formatMoney(lit ? lit.value : total)}</span>
          {lit && <span className="tabular text-[11px] font-semibold text-primary">{formatShare(lit.value / total)}</span>}
        </div>
      </div>

      {slices.length === 0 ? (
        <p className="flex-1 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="-mr-1.5 flex min-w-36 flex-1 flex-col gap-0.5">
          {shown.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={s.id === chosen}
                onClick={() => choose(s.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(s.id)}
                onPointerLeave={() => setPointed(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPointed(s.id)}
                onBlur={() => setPointed(null)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] transition focus-visible:outline-2 focus-visible:outline-primary",
                  s === lit && "bg-muted",
                  lit && s !== lit && "opacity-50",
                )}
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: s === lit ? "var(--mark)" : chartShade(i) }}
                />
                <span className="flex-1 truncate text-left font-medium">{s.label}</span>
                <span className="tabular shrink-0 font-bold">{formatMoney(s.value)}</span>
              </button>
            </li>
          ))}
          {folds && (
            <li>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] text-muted-foreground transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
              >
                <ChevronDown aria-hidden className={cn("-mx-0.5 size-3.5 shrink-0 transition-transform", open && "rotate-180")} strokeWidth={2.4} />
                <span className="flex-1 text-left font-medium">{open ? "Show less" : `Show ${hidden.length} more`}</span>
                {/* What the folded rows add up to, so the list always matches the total. */}
                {!open && <span className="tabular shrink-0 font-bold">{formatMoney(hidden.reduce((n, s) => n + s.value, 0))}</span>}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
