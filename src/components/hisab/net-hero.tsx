import Link from "next/link";

import { formatMoney, splitMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Home's main card: your net position over a fine scale that leans to the heavier side.
 * The number is large but light, and stays neutral: the scale has the only color.
 */
export function NetHero({ receivable, payable, className }: { receivable: number; payable: number; className?: string }) {
  const { whole, fraction } = splitMoney(receivable - payable);
  // Read from the rounded amount, so a rounding error in the sum can't tip it.
  const even = !/[1-9]/.test(whole + fraction);
  const digits = even ? "0" : whole.replace(/[−৳]/g, "");
  return (
    <section
      className={cn("glass-card @container flex min-w-0 flex-col justify-between gap-7 rounded-xl p-5 md:p-4", className)}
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
          {even ? "You are even with everyone" : receivable > payable ? "In your favour" : "More to pay than to collect"}
        </p>
      </div>
      <div className="flex flex-col gap-2 md:gap-3">
        <Scale receivable={receivable} payable={payable} />
        <div className="flex justify-between gap-3">
          <Side kind="get" amount={receivable} />
          <Side kind="give" amount={payable} />
        </div>
      </div>
    </section>
  );
}

/** Ticks on either side of the middle one. */
const HALF = 24;

/**
 * Which side is heavier, and by how much: the marker rests in the middle when both are the same,
 * and at an end when there is only one. The ticks are brightest around it, like a lit instrument.
 */
function Scale({ receivable, payable }: { receivable: number; payable: number }) {
  const total = receivable + payable;
  const place = total > 0 ? payable / total : 0.5;
  return (
    <div aria-hidden className="relative h-9 md:h-22">
      <svg className="absolute inset-0 size-full overflow-visible">
        {Array.from({ length: HALF * 2 + 1 }, (_, i) => {
          const at = i / (HALF * 2);
          const x = `${Math.round(at * 10000) / 100}%`;
          const light = Math.max(0, 1 - Math.abs(at - place) * 2.2);
          return (
            <line
              key={i}
              x1={x}
              x2={x}
              // The ends, the quarters and the middle are longer.
              y1={i % (HALF / 2) === 0 ? "26%" : "38%"}
              y2="80%"
              strokeWidth={1.5}
              strokeLinecap="round"
              className={total === 0 || i === HALF ? "stroke-line-strong" : i < HALF ? "stroke-get-mark" : "stroke-give-mark"}
              opacity={total === 0 ? 0.5 : Math.round((0.3 + 0.7 * light) * 100) / 100}
            />
          );
        })}
      </svg>
      {/* As wide as the scale, so moving it by a percentage moves the marker along the scale. */}
      <span className="lean absolute inset-0" style={{ transform: `translateX(${Math.round((place - 0.5) * 10000) / 100}%)` }}>
        <span className="absolute top-0 left-1/2 h-full w-[3px] -translate-x-1/2 rounded-full bg-foreground" />
      </span>
    </div>
  );
}

function Side({ kind, amount }: { kind: "get" | "give"; amount: number }) {
  const get = kind === "get";
  return (
    <Link
      href={`/ledger?filter=${kind}`}
      className={cn(
        "-m-2 flex min-w-0 flex-col rounded-lg p-2 transition active:scale-[0.985] hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-primary",
        !get && "items-end text-right",
      )}
    >
      <span className="tabular text-[17px] leading-6 font-semibold tracking-tight">{formatMoney(amount)}</span>
      <span className="text-xs text-muted-foreground">{get ? "Owed to you" : "You owe"}</span>
    </Link>
  );
}
