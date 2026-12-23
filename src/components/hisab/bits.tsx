import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";

import { LogoMark } from "@/components/brand/logo";
import { avatarHue, formatMoney, initials, splitMoney } from "@/lib/format";
import { themed } from "@/lib/themes";

/** A hero amount with its decimals dimmed: "৳61,300" + ".63". */
export function Amount({ value, className }: { value: number; className?: string }) {
  const { whole, fraction } = splitMoney(value);
  return (
    <span className={cn("tabular", className)}>
      {whole}
      <span className="opacity-55">{fraction}</span>
    </span>
  );
}

/** Colored 40px initials circle, the same for contacts and expense categories. */
function InitialsBadge({
  label,
  color,
}: {
  label: string;
  color: string;
}) {
  return (
    <span
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-foreground"
      style={{ background: `color-mix(in oklab, ${themed(color)} 22%, transparent)` }}
    >
      {label}
    </span>
  );
}

export function ContactAvatar({ id, name }: { id: string; name: string }) {
  return <InitialsBadge label={initials(name)} color={avatarHue(id)} />;
}

export function CategoryBadge({ name = "Other", color }: { name?: string; color?: string | null }) {
  return <InitialsBadge label={initials(name)} color={color ?? "#737373"} />;
}

/** A flat card: title on the left, one action or value on the right. */
export function Card({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section data-reveal className={cn("glass flex min-w-0 flex-col gap-3 rounded-xl p-4", className)}>
      {title && (
        <div className="flex min-h-7 items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** What people owe you (`get`) or what you owe them (`give`), as a tinted tile. */
export function BalanceTile({
  kind,
  amount,
  people,
  className,
}: {
  kind: "get" | "give";
  amount: number;
  people?: number;
  className?: string;
}) {
  const get = kind === "get";
  const Icon = get ? ArrowDownLeft : ArrowUpRight;
  return (
    <Link
      href={`/ledger?filter=${kind}`}
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-lg px-3.5 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        get ? "bg-get-soft" : "bg-give-soft",
        className,
      )}
    >
      <span className={cn("flex items-center gap-1 text-xs font-semibold", get ? "text-get" : "text-give")}>
        <Icon className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />
        {get ? "Owed to you" : "You owe"}
      </span>
      <span className="tabular text-xl font-bold tracking-tight">{formatMoney(amount)}</span>
      {people !== undefined && (
        <span className="text-xs text-muted-foreground">
          {get ? "by" : "to"} {people} {people === 1 ? "person" : "people"}
        </span>
      )}
    </Link>
  );
}

/** The two lines of text in a list row. */
export function RowText({ title, detail }: { title: React.ReactNode; detail?: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-sm font-semibold">{title}</span>
      {detail && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
    </span>
  );
}

/** The amount at the end of a list row, with an optional note under it. */
export function RowAmount({ children, note, tone }: { children: React.ReactNode; note?: React.ReactNode; tone?: "get" | "give" }) {
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5">
      <span className={cn("tabular text-sm font-bold", tone === "get" && "text-get", tone === "give" && "text-give")}>{children}</span>
      {note && <span className="tabular text-xs text-muted-foreground">{note}</span>}
    </span>
  );
}

/** Shown in place of a list that has nothing in it. */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>;
}

export type DonutSegment = { value: number; color: string; label: string };

/** Rounded, so the server and every browser write the same number. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Ring chart for category spending. Each slice fades from a light tint to its own color.
 * Plain SVG, so it renders on the server.
 */
export function Donut({
  segments,
  size = 120,
  thickness = 14,
  label,
  children,
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  label: string;
  children?: React.ReactNode;
}) {
  const id = useId();
  const mid = size / 2;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const slices = segments.filter((s) => s.value > 0);
  const gap = slices.length > 1 ? 3 : 0;
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  // The gaps come off the whole ring first, so even a tiny slice keeps its true share.
  const lengths = slices.map((s) => (s.value / total) * (c - gap * slices.length));
  const point = (at: number) => ({ x: round2(mid + r * Math.cos(at / r)), y: round2(mid + r * Math.sin(at / r)) });

  const arcs = slices.map((s, i) => {
    const start = lengths.slice(0, i).reduce((sum, len) => sum + len + gap, 0);
    return {
      ...s,
      gradient: `${id}-${i}`,
      dash: round2(lengths[i]),
      offset: round2(start),
      // End to end, or straight across the ring for a slice longer than half of it.
      from: point(start),
      to: point(start + Math.min(lengths[i], c / 2)),
    };
  });

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          {arcs.map((s) => (
            <linearGradient
              key={s.gradient}
              id={s.gradient}
              gradientUnits="userSpaceOnUse"
              x1={s.from.x}
              y1={s.from.y}
              x2={s.to.x}
              y2={s.to.y}
            >
              <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${themed(s.color)} 50%, white)` }} />
              <stop offset="1" style={{ stopColor: themed(s.color) }} />
            </linearGradient>
          ))}
        </defs>
        <g transform={`rotate(-90 ${mid} ${mid})`} fill="none" strokeWidth={thickness}>
          {arcs.length === 0 && <circle cx={mid} cy={mid} r={r} className="stroke-muted" />}
          {arcs.map((s) => (
            <circle
              key={s.gradient}
              cx={mid}
              cy={mid}
              r={r}
              stroke={`url(#${s.gradient})`}
              strokeDasharray={`${s.dash} ${round2(c)}`}
              strokeDashoffset={-s.offset}
            />
          ))}
        </g>
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex min-h-11 items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col">
        {eyebrow && <span className="text-[13px] font-medium text-muted-foreground">{eyebrow}</span>}
        <h1
          className={cn(
            "flex items-baseline gap-2.5 font-bold tracking-tight",
            // Smaller on narrow phones, so a long title clears the controls beside it.
            eyebrow ? "text-2xl" : "text-[30px] leading-tight max-[389px]:text-[26px] max-[339px]:text-[20px] md:text-2xl md:leading-8",
          )}
        >
          {/* Phones only: from `md` up the sidebar carries the logo. */}
          <LogoMark className="h-[0.93em] w-auto md:hidden" />
          {title}
        </h1>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  );
}
