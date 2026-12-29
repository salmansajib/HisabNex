import Link from "next/link";
import { useId } from "react";

import type { NetDay } from "@/lib/data";
import { formatMoney, formatShortDate, splitMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Home's main card: your net position, over a line of where it has been against zero.
 * The number is large but light, and stays neutral: the line has the only color.
 */
export function NetHero({
  receivable,
  payable,
  history,
  today,
  className,
}: {
  receivable: number;
  payable: number;
  /** The net position per day, today last. */
  history: NetDay[];
  today: string;
  className?: string;
}) {
  const { whole, fraction } = splitMoney(receivable - payable);
  // Read from the rounded amount, so a rounding error in the sum can't tip it.
  const even = !/[1-9]/.test(whole + fraction);
  const digits = even ? "0" : whole.replace(/[−৳]/g, "");
  return (
    <section
      className={cn("net-card @container [--rise-from:1] flex min-w-0 flex-col justify-between gap-7 rounded-xl p-4", className)}
    >
      <div className="flex min-w-0 flex-col">
        <h2 className="flex min-h-7 items-center text-[15px] font-bold">Net position</h2>
        {/* Sized by the card's width, and smaller for long amounts, so any amount fits on one line. */}
        <p
          className="tabular mt-2 leading-[1.05] font-medium tracking-[-0.045em] whitespace-nowrap"
          style={{ fontSize: `clamp(24px, ${Math.min(22, Math.round(130 / whole.length))}cqi, 80px)` }}
        >
          {!even && receivable < payable && "−"}
          <span className="mr-[0.18em] inline-block -translate-y-[0.62em] text-[0.46em] leading-none text-muted-foreground">৳</span>
          {digits}
          {!even && fraction !== ".00" && (
            <span className="text-[0.46em] tracking-normal text-muted-foreground">{fraction}</span>
          )}
        </p>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {standing(history, today)}
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <Horizon history={history} today={today} />
        <div className="flex justify-between gap-3">
          <Side kind="get" amount={receivable} />
          <Side kind="give" amount={payable} />
        </div>
      </div>
    </section>
  );
}

/** Percentages of the plot, rounded so the server and every browser write the same number. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Half the thickness of the line, as a percentage of the plot's height. */
const BAND = 2;

/** How long the balance has been on its side of zero: "Below zero since 26 Dec". */
function standing(history: NetDay[], today: string) {
  const side = Math.sign(history[history.length - 1].net);
  if (side === 0) return "You are even with everyone";
  const where = side > 0 ? "Above zero" : "Below zero";
  const before = history.findLastIndex((d) => Math.sign(d.net) !== side);
  if (before === -1) return `${where} for the last ${history.length} days`;
  const since = formatShortDate(history[before + 1].date, today);
  if (since === "Today") return `Went ${where.toLowerCase()} today`;
  return `${where} since ${since === "Yesterday" ? "yesterday" : since}`;
}

/**
 * The net position at the end of each day, as a line over or under zero. Its color changes
 * where it crosses. The scale always includes zero, so the distance from it is honest.
 */
function Horizon({ history, today }: { history: NetDay[]; today: string }) {
  const id = useId();
  const nets = history.map((d) => d.net);
  const top = Math.max(0, ...nets);
  const range = top - Math.min(0, ...nets);
  const place = (net: number) => (range > 0 ? round2(((top - net) / range) * 100) : 50);
  const zero = place(0);
  const points = nets.map((net, i) => ({ x: round2((i / (nets.length - 1)) * 100), y: place(net) }));
  // Each curve leaves and arrives level, so the line never passes a day's real balance.
  const line = points
    .map((p, i) => {
      if (i === 0) return `M${p.x} ${p.y}`;
      const prev = points[i - 1];
      const mid = round2((prev.x + p.x) / 2);
      return `C${mid} ${prev.y} ${mid} ${p.y} ${p.x} ${p.y}`;
    })
    .join("");
  const last = nets[nets.length - 1];
  // On the side of zero that the line doesn't start on, so the two don't overlap.
  const labelAbove = (nets.find((n) => n !== 0) ?? 0) < 0;

  return (
    <div
      role="img"
      aria-label={`Net position over the last ${history.length} days: from ${signedMoney(nets[0])} to ${signedMoney(last)}`}
      className="flex flex-col gap-3"
    >
      <div aria-hidden className="relative h-16 md:h-22">
        <span className="absolute inset-x-0 border-t border-dashed border-line-strong/60" style={{ top: `${zero}%` }} />
        <span
          className={cn("absolute left-0 text-[11px] leading-4 text-muted-foreground", labelAbove ? "-translate-y-[calc(100%+4px)]" : "translate-y-1")}
          style={{ top: `${zero}%` }}
        >
          Zero
        </span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="draw absolute inset-0 size-full overflow-visible">
          <defs>
            {/* Hard changes of color, with a neutral band as thick as the line for days at zero. */}
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
              <stop offset={`${round2(zero - BAND)}%`} style={{ stopColor: "var(--get-mark)" }} />
              <stop offset={`${round2(zero - BAND)}%`} style={{ stopColor: "var(--line-strong)" }} />
              <stop offset={`${round2(zero + BAND)}%`} style={{ stopColor: "var(--line-strong)" }} />
              <stop offset={`${round2(zero + BAND)}%`} style={{ stopColor: "var(--give-mark)" }} />
            </linearGradient>
          </defs>
          <path
            d={line}
            fill="none"
            stroke={range > 0 ? `url(#${id})` : "var(--line-strong)"}
            strokeWidth={2.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* Not in the SVG: it stretches, which would squash the dot. */}
        <span
          className="appear absolute right-0 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
          style={{ top: `${place(last)}%` }}
        />
      </div>
      <div aria-hidden className="flex justify-between text-[11px] text-muted-foreground">
        <span>{formatShortDate(history[0].date, today)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

const signedMoney = (net: number) => formatMoney(net, net < 0 ? { sign: "minus" } : {});

function Side({ kind, amount }: { kind: "get" | "give"; amount: number }) {
  const get = kind === "get";
  return (
    <Link
      href={`/ledger?filter=${kind}`}
      className={cn(
        // One line each when both fit; a long amount goes under its label.
        "-m-2 flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-lg p-2 transition active:scale-[0.985] hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-primary",
        !get && "justify-end text-right",
      )}
    >
      <span className="text-xs text-muted-foreground">{get ? "Owed to you" : "You owe"}</span>
      <span className="tabular text-[15px] leading-6 font-semibold tracking-tight">{formatMoney(amount)}</span>
    </Link>
  );
}
