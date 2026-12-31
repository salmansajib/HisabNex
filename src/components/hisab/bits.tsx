import { ArrowDownLeft, ArrowUpRight, Clock } from "lucide-react";
import Link from "next/link";
import { pageHeader } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { LogoMark } from "@/components/brand/logo";
import { AccountSlot } from "@/components/shell/account-slot";
import { CATEGORY_ICONS } from "@/lib/category-icons";
import { avatarHue, formatMoney, initials } from "@/lib/format";
import { themed } from "@/lib/colors";

const tinted = (color: string) => ({ background: `color-mix(in oklab, ${themed(color)} 22%, transparent)` });

/** A person or shop: a 40px circle with their initials. */
export function ContactAvatar({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold", className)}
      style={tinted(avatarHue(id))}
    >
      {initials(name)}
    </span>
  );
}

/** A category's icon alone, or its initials when it has none. The parent sets the color. */
export function CategoryIcon({ name = "Other", icon, className }: { name?: string; icon?: string | null; className?: string }) {
  const Icon = CATEGORY_ICONS[icon ?? (name === "Other" ? "circle-ellipsis" : "")]?.icon;
  if (Icon) return <Icon aria-hidden className={cn("size-[18px] shrink-0", className)} strokeWidth={2} />;
  return (
    <span aria-hidden className={cn("flex size-[18px] shrink-0 items-center justify-center text-[11px] font-bold", className)}>
      {initials(name)}
    </span>
  );
}

/**
 * An expense category: a 40px rounded square with its icon, or its initials when it has none.
 * `quiet` is a bare neutral icon, for beside a chart that should have the only color.
 */
export function CategoryBadge({
  name = "Other",
  color,
  icon,
  quiet = false,
}: {
  name?: string;
  color?: string | null;
  icon?: string | null;
  quiet?: boolean;
}) {
  const Icon = CATEGORY_ICONS[icon ?? (name === "Other" ? "circle-ellipsis" : "")]?.icon;
  if (quiet) {
    return (
      <span
        aria-hidden
        className="flex size-5 shrink-0 items-center justify-center text-[11px] font-bold text-muted-foreground"
      >
        {Icon ? <Icon className="size-[18px]" strokeWidth={2} /> : initials(name)}
      </span>
    );
  }
  const base = color ?? "#737373";
  return (
    <span
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold"
      style={{ ...tinted(base), color: `color-mix(in oklab, ${themed(base)} 45%, var(--foreground))` }}
    >
      {Icon ? <Icon className="size-[18px]" strokeWidth={2.2} /> : initials(name)}
    </span>
  );
}

/** A card: title on the left, one action or value on the right. */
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
    <section className={cn("glass-card flex min-w-0 flex-col gap-3 rounded-xl p-4", className)}>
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

/** What people owe you (`get`) or what you owe them (`give`), as a card lit by its color. */
export function BalanceTile({
  kind,
  amount,
  people,
}: {
  kind: "get" | "give";
  amount: number;
  people?: number;
}) {
  const get = kind === "get";
  const Icon = get ? ArrowDownLeft : ArrowUpRight;
  return (
    <Link
      href={`/ledger?filter=${kind}`}
      className={cn(
        "tone-card flex min-w-0 flex-col gap-1 rounded-xl p-4 transition active:scale-[0.985] max-[359px]:px-2.5 hover:border-(--tone)/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        get ? "[--tone:var(--get-mark)]" : "[--tone:var(--give-mark)]",
      )}
    >
      <span className={cn("flex items-center gap-1 text-xs font-semibold", get ? "text-get" : "text-give")}>
        <Icon className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />
        {get ? "Owed to you" : "You owe"}
      </span>
      <span className="tabular text-2xl font-extrabold tracking-tight max-[359px]:text-xl md:text-[28px] md:leading-9">{formatMoney(amount)}</span>
      {people !== undefined && (
        <span className="text-xs text-muted-foreground">
          {get ? "by" : "to"} {people} {people === 1 ? "person" : "people"}
        </span>
      )}
    </Link>
  );
}

/** Marks an entry that is only on this device so far. Goes before the row's other details. */
export function WaitingMark({ alone = false }: { alone?: boolean }) {
  return (
    <span className="font-semibold text-foreground">
      <Clock className="mr-1 inline size-3 -translate-y-px" strokeWidth={2.4} aria-hidden />
      Waiting to sync{!alone && " · "}
    </span>
  );
}

/** The two lines of text in a list row. */
export function RowText({ title, detail, waiting }: { title: React.ReactNode; detail?: React.ReactNode; waiting?: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-sm font-semibold">{title}</span>
      {(detail || waiting) && (
        <span className="truncate text-xs text-muted-foreground">
          {waiting && <WaitingMark alone={!detail} />}
          {detail}
        </span>
      )}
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

/** A page title with its controls. From `md` up it ends with the account menu. */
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
    <header className={cn(pageHeader, "justify-between")}>
      <div className="flex min-w-0 flex-col">
        {eyebrow && <span className="text-[13px] font-medium text-muted-foreground">{eyebrow}</span>}
        <h1
          className={cn(
            "flex items-baseline gap-2.5 font-bold tracking-tight",
            // Smaller on narrow phones, so a long title clears the controls beside it.
            eyebrow ? "text-2xl" : "text-[30px] leading-tight max-[389px]:text-[26px] max-[339px]:text-[20px] md:text-2xl md:leading-8",
          )}
        >
          <LogoMark className="h-[0.93em] w-auto" />
          {title}
        </h1>
      </div>
      <div className="flex items-center gap-2">
        {children}
        <AccountSlot />
      </div>
    </header>
  );
}
