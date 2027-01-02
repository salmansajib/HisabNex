"use client";

import { format, getDaysInMonth, parseISO } from "date-fns";
import { ChevronDown } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";

import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CELL = "tabular flex h-9 items-center justify-center rounded-lg text-[13px] font-semibold";

/**
 * How much of the accent a day gets. The square root keeps small days visible
 * in a month with one very big one.
 */
const shade = (share: number) => `color-mix(in oklab, var(--lit) ${Math.round(10 + Math.sqrt(share) * 40)}%, transparent)`;

/**
 * A month of spending: the more spent on a day, the stronger its color. Pointing at a day
 * shows its amount; choosing it is up to `onSelect`. Days without spending can't be chosen.
 * Phones start with it folded, so the list below stays near.
 */
export function MonthCalendar({
  month,
  today,
  totals,
  selected,
  onSelect,
}: {
  /** "YYYY-MM" */
  month: string;
  /** "YYYY-MM-DD" */
  today: string;
  /** Spending by "YYYY-MM-DD". Days without any are left out. */
  totals: Map<string, number>;
  selected: string | null;
  onSelect: (date: string | null) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);
  /** The day the Tab key lands on; the arrow keys reach the others. */
  const [tabStop, setTabStop] = useState<string | null>(null);

  const first = parseISO(`${month}-01`);
  const dates = Array.from({ length: getDaysInMonth(first) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const spent = dates.filter((d) => totals.has(d));
  const max = Math.max(0, ...totals.values());
  const highest = spent.find((d) => totals.get(d) === max);

  const has = (date: string | null) => (date && totals.has(date) ? date : undefined);
  const shown = has(pointed) ?? has(selected);
  const stop = has(tabStop) ?? has(selected) ?? spent[0];

  const describe = (date: string) => `${format(parseISO(date), "d MMM")} · ${formatMoney(totals.get(date) ?? 0)}`;

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") {
      setPointed(null);
      return onSelect(null);
    }
    const buttons = [...e.currentTarget.querySelectorAll("button")];
    const i = buttons.findIndex((b) => b === e.target);
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons[to]?.focus();
  };

  return (
    <section className="glass-card flex min-w-0 flex-col rounded-xl p-4 md:gap-3">
      <div className="relative flex min-h-7 items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">
          <span className="max-md:hidden">Calendar</span>
          {/* Covers the whole heading, so all of it can be tapped. */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1.5 rounded-lg after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden"
          >
            Calendar
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} aria-hidden />
          </button>
        </h2>
        <span className="tabular truncate text-xs font-medium text-muted-foreground">
          {shown ? describe(shown) : highest && `Highest ${describe(highest)}`}
        </span>
      </div>

      <div
        id={id}
        role="group"
        aria-label={`Spending by day in ${format(first, "MMMM yyyy")}`}
        onKeyDown={onKeyDown}
        className={cn("grid grid-cols-7 gap-1 max-md:mt-3", !open && "max-md:hidden")}
      >
        {WEEKDAYS.map((d) => (
          <span key={d} aria-hidden className="pb-1 text-center text-[11px] font-medium text-muted-foreground">
            {d}
          </span>
        ))}
        {dates.map((date, i) => {
          const total = totals.get(date);
          const place = i === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined;
          const isToday = date === today && "relative after:absolute after:bottom-1 after:size-1 after:rounded-full after:bg-current";
          if (total === undefined) {
            return (
              <span key={date} style={place} className={cn(CELL, "text-muted-foreground", date > today && "opacity-45", isToday)}>
                {i + 1}
              </span>
            );
          }
          const on = date === selected;
          return (
            <button
              key={date}
              type="button"
              tabIndex={date === stop ? 0 : -1}
              aria-pressed={on}
              aria-label={`${format(parseISO(date), "EEEE d MMMM")}, ${formatMoney(total)}`}
              onClick={() => onSelect(on ? null : date)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(date)}
              onPointerLeave={() => setPointed(null)}
              onFocus={(e) => {
                setTabStop(date);
                if (e.currentTarget.matches(":focus-visible")) setPointed(date);
              }}
              onBlur={() => setPointed(null)}
              style={{ ...place, background: on ? undefined : shade(total / max) }}
              className={cn(
                CELL,
                "transition active:scale-[0.94] hover:brightness-95 dark:hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                on && "bg-primary text-primary-foreground",
                isToday,
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
}
