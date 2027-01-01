"use client";

import { format, parseISO, subDays } from "date-fns";
import { Banknote, CalendarDays, ChevronDown, CreditCard, Landmark, Plus, Smartphone, Users, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useGlide } from "@/components/motion/use-glide";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { paymentMethodLabel } from "@/lib/format";
import { chip } from "@/lib/ui";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database";
import type { EntryKind } from "./quick-add-context";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** The kind of entry, as words over a hairline. The line under the current one slides to the next. */
export function KindTabs({
  options,
  value,
  onChange,
  className,
}: {
  options: readonly { value: EntryKind; label: string }[];
  value: EntryKind;
  onChange: (value: EntryKind) => void;
  className?: string;
}) {
  const group = useGlide<HTMLDivElement>(value);
  return (
    <div ref={group} role="tablist" aria-label="Entry type" className={cn("relative flex justify-between gap-3", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative h-10 rounded-sm text-[13px] font-semibold whitespace-nowrap transition-colors max-[359px]:text-xs",
            FOCUS,
            o.value === value ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {o.value === value && (
            <span data-marker aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-top-left rounded-full bg-foreground" />
          )}
        </button>
      ))}
    </div>
  );
}

type Tile = { id: string; label: string; visual: ReactNode };

/** 8px of padding all round: a 28px picture, 4px, and a 16px line of text make 48 of the 64px. */
const TILE = `flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-2 max-md:px-1.5 text-[11px] leading-4 font-semibold transition active:scale-[0.96] ${FOCUS}`;

/** One height for icons and initials, so the names under them line up. */
const VISUAL = "flex h-7 items-center";

/**
 * Categories or people as even tiles: four across on desktop, `swipe` rows on phones.
 * Past `limit` the rest wait behind "More"; the chosen one always shows.
 */
export function TilePicker({
  name,
  legend,
  error,
  items,
  value,
  onChange,
  onNew,
  swipe,
  limit,
}: {
  /** The field's name in the schema, so the form can go to it when it has a problem. */
  name: string;
  legend: string;
  /** Shown beside the legend, where it moves nothing and stays in view on a phone. */
  error?: string;
  items: Tile[];
  value: string;
  onChange: (id: string) => void;
  onNew: () => void;
  /** How many rows to swipe through on a phone. Leave out on desktop, where nothing swipes. */
  swipe?: 1 | 2;
  /** How many tiles fit, "New" included. */
  limit: number;
}) {
  const [all, setAll] = useState(false);
  const folded = !swipe && !all && items.length + 1 > limit;
  let shown = items;
  if (folded) {
    shown = items.slice(0, limit - 2);
    const chosen = items.find((i) => i.id === value);
    if (chosen && !shown.includes(chosen)) shown = [...shown.slice(0, -1), chosen];
  }
  // The columns on a phone are sized so that one is always cut off, to show there is more.
  const quiet = "text-muted-foreground hover:bg-foreground/5 hover:text-foreground";

  return (
    <fieldset data-field={name} className="min-w-0">
      <legend className="mb-1 text-xs font-semibold text-muted-foreground">
        {legend}
        {error && (
          <>
            <span aria-hidden> · </span>
            <span role="alert" className="text-give">
              {error}
            </span>
          </>
        )}
      </legend>
      <div
        className={cn(
          "grid gap-x-1 gap-y-0.5",
          swipe
            ? "-mx-4 auto-cols-[max(5rem,22%)] grid-flow-col overflow-x-auto scroll-px-4 px-4 py-1 [scrollbar-width:none]"
            : "-mx-1 grid-cols-4",
          swipe === 2 && "grid-rows-2",
        )}
      >
        {shown.map((item) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={selected}
              title={item.label}
              className={cn(TILE, selected ? "bg-foreground/10 text-foreground" : quiet)}
            >
              <span className={cn(VISUAL, selected && "text-primary")}>{item.visual}</span>
              <span className="w-full truncate text-center">{item.label}</span>
            </button>
          );
        })}
        {folded && (
          <button type="button" onClick={() => setAll(true)} className={cn(TILE, quiet)}>
            <span className={VISUAL}>
              <Users className="size-5" aria-hidden />
            </span>
            {items.length - shown.length} more
          </button>
        )}
        <button type="button" onClick={onNew} aria-label={`New: ${legend}`} className={cn(TILE, quiet)}>
          <span className={VISUAL}>
            <Plus className="size-5" aria-hidden />
          </span>
          New
        </button>
      </div>
    </fieldset>
  );
}

const FIELD = `flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-sunken px-4 text-left text-sm font-semibold transition hover:brightness-95 dark:hover:brightness-125 active:scale-[0.98] ${FOCUS}`;

const METHODS: { value: PaymentMethod; icon: LucideIcon }[] = [
  { value: "cash", icon: Banknote },
  { value: "card", icon: CreditCard },
  { value: "mobile_wallet", icon: Smartphone },
  { value: "bank", icon: Landmark },
];

export function PaidWithField({ value, onChange }: { value: PaymentMethod; onChange: (value: PaymentMethod) => void }) {
  const Icon = METHODS.find((m) => m.value === value)?.icon ?? Banknote;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Paid with ${paymentMethodLabel[value]}`} className={FIELD}>
        <Icon className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{paymentMethodLabel[value]}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent sideOffset={6} className="min-w-44">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as PaymentMethod)}>
          {METHODS.map(({ value: v, icon: MethodIcon }) => (
            <DropdownMenuRadioItem key={v} value={v} className="h-11 gap-2.5 px-2.5 font-semibold">
              <MethodIcon className="size-[18px] text-muted-foreground" aria-hidden />
              {paymentMethodLabel[v]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The day, `yyyy-MM-dd`. Opens Today and Yesterday over a calendar; later days can't be picked. */
export function DateField({ value, today, onChange }: { value: string; today: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const yesterday = format(subDays(parseISO(today), 1), "yyyy-MM-dd");
  const label = value === today ? "Today" : value === yesterday ? "Yesterday" : format(parseISO(value), "d MMM yyyy");
  const pick = (day: string) => {
    onChange(day);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={`Date: ${label}`} className={FIELD}>
        <CalendarDays className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} collisionPadding={12} aria-label="Pick a date" className="w-auto">
        <div className="flex gap-2">
          <button type="button" onClick={() => pick(today)} aria-pressed={value === today} className={chip(value === today)}>
            Today
          </button>
          <button type="button" onClick={() => pick(yesterday)} aria-pressed={value === yesterday} className={chip(value === yesterday)}>
            Yesterday
          </button>
        </div>
        <Calendar
          mode="single"
          selected={parseISO(value)}
          defaultMonth={parseISO(value)}
          today={parseISO(today)}
          disabled={{ after: parseISO(today) }}
          endMonth={parseISO(today)}
          onSelect={(day) => pick(day ? format(day, "yyyy-MM-dd") : value)}
          className="p-0 [--cell-size:--spacing(9)]"
        />
      </PopoverContent>
    </Popover>
  );
}
