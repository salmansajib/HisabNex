import { cn } from "@/lib/utils";

import { avatarHue, initials } from "@/lib/format";

const money2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A hero amount with its decimals dimmed: "৳61,300" + ".63". */
export function Amount({ value, className }: { value: number; className?: string }) {
  const text = `৳${money2.format(Math.abs(value))}`;
  const dot = text.lastIndexOf(".");
  return (
    <span className={cn("tabular", className)}>
      {value < 0 ? "−" : ""}
      {text.slice(0, dot)}
      <span className="opacity-55">{text.slice(dot)}</span>
    </span>
  );
}

/** Colored initials circle (contacts) or rounded square (expense categories). */
export function InitialsBadge({
  label,
  color,
  shape = "circle",
  size = 40,
  className,
}: {
  label: string;
  color: string;
  shape?: "circle" | "square";
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center text-[13px] font-bold text-foreground",
        shape === "circle" ? "rounded-full" : "rounded-xl",
        className,
      )}
      style={{ width: size, height: size, background: `color-mix(in oklab, ${color} 22%, transparent)` }}
    >
      {label}
    </span>
  );
}

export function ContactAvatar({ id, name, size = 40 }: { id: string; name: string; size?: number }) {
  return <InitialsBadge label={initials(name)} color={avatarHue(id)} size={size} />;
}

export type DonutSegment = { value: number; color: string; label: string };

/** Ring chart for category spending. Plain SVG, so it renders on the server. */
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
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const gap = segments.length > 1 ? Math.min(4, c * 0.01) : 0;
  const arcs = segments.map((s, i) => {
    const before = segments.slice(0, i).reduce((sum, x) => sum + x.value, 0);
    const len = (s.value / total) * c;
    return { ...s, dash: Math.max(len - gap, 0.01), offset: (before / total) * c };
  });

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`} fill="none" strokeWidth={thickness}>
          <circle cx={size / 2} cy={size / 2} r={r} className="stroke-muted" />
          {arcs.map((s) => (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={s.color}
              strokeDasharray={`${s.dash} ${c - s.dash}`}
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
      <div className="flex flex-col">
        {eyebrow && <span className="text-[13px] font-medium text-muted-foreground">{eyebrow}</span>}
        <h1 className={cn("font-bold tracking-tight", eyebrow ? "text-2xl" : "text-[30px] leading-tight")}>{title}</h1>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  );
}
