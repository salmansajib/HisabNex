"use client";

import { addMonths, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { button, chip, rowTile } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import type { ExpenseCategory, ExpenseWithCategory } from "@/lib/data";
import { editFromExpense } from "@/lib/entry-edit";
import { formatDayLabel, formatMoney, paymentMethodLabel } from "@/lib/format";
import type { PaymentMethod } from "@/types/database";
import { Card, CategoryBadge, EmptyState, PageHeader, RowAmount, RowText } from "./bits";
import { CategoryStems } from "./category-stems";
import { MonthCalendar } from "./month-calendar";
import { PaidWith } from "./paid-with";

/** The day in the address, when it is a real one that isn't in the future. */
const readDay = (param: string | null, today: string) =>
  param && /^\d{4}-\d{2}-\d{2}$/.test(param) && param <= today && !Number.isNaN(parseISO(param).getTime()) ? param : null;

/** Totals per key, biggest first. */
function totalsBy<K>(expenses: ExpenseWithCategory[], key: (e: ExpenseWithCategory) => K) {
  const map = new Map<K, number>();
  for (const e of expenses) map.set(key(e), (map.get(key(e)) ?? 0) + e.amount);
  return new Map([...map].sort((a, b) => b[1] - a[1]));
}

/** Keeps the element's height in `--h`, so a sticky panel taller than the window can still show its end. */
function trackHeight(el: HTMLElement | null) {
  if (!el) return;
  const observer = new ResizeObserver(() => el.style.setProperty("--h", `${el.offsetHeight}px`));
  observer.observe(el);
  return () => observer.disconnect();
}

/** A filter that is on, above the list. Pressing it takes the filter off. */
function FilterChip({ children, onClear }: { children: React.ReactNode; onClear: () => void }) {
  return (
    <button type="button" onClick={onClear} className={cn(chip(true), "animate-in fade-in-0 zoom-in-90")}>
      {children}
      <X className="size-3.5" aria-label="Clear filter" />
    </button>
  );
}

export function ExpensesView({
  expenses,
  categories,
  today,
}: {
  expenses: ExpenseWithCategory[];
  categories: ExpenseCategory[];
  today: string;
}) {
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  // The URL holds the day, so the week chart on Home can link to it. A new day starts from its
  // own month without other filters: Next can keep this page's old state between visits.
  const day = readDay(useSearchParams().get("date"), today);
  // A day picked in the calendar here keeps them.
  const [lastDay, setLastDay] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  if (day !== lastDay) {
    setLastDay(day);
    setPickedDay(null);
    if (day && day !== pickedDay) {
      setMonth(day.slice(0, 7));
      setMethod(null);
      setCategoryId(null);
    }
  }
  const pickDay = (date: string | null) => {
    if (date === day) return;
    setPickedDay(date);
    window.history.replaceState(null, "", date ? `/expenses?date=${date}` : "/expenses");
  };
  const clearFilters = () => {
    pickDay(null);
    setMethod(null);
    setCategoryId(null);
  };

  const shift = (n: number) => {
    clearFilters();
    setMonth(format(addMonths(parseISO(`${month}-01`), n), "yyyy-MM"));
  };

  const inMonth = useMemo(() => expenses.filter((e) => e.expense_date.startsWith(month)), [expenses, month]);
  const total = inMonth.reduce((s, e) => s + e.amount, 0);

  const byCategory = useMemo(
    () =>
      categories
        .map((c) => ({ category: c, total: inMonth.filter((e) => e.category_id === c.id).reduce((s, e) => s + e.amount, 0) }))
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total),
    [categories, inMonth],
  );

  const byDay = useMemo(() => totalsBy(inMonth, (e) => e.expense_date), [inMonth]);
  const byMethod = useMemo(() => totalsBy(inMonth, (e) => e.payment_method), [inMonth]);

  const visible = inMonth.filter(
    (e) =>
      (!day || e.expense_date === day) &&
      (!method || e.payment_method === method) &&
      (!categoryId || e.category_id === categoryId),
  );

  const days = useMemo(() => {
    const map = new Map<string, ExpenseWithCategory[]>();
    for (const e of visible) map.set(e.expense_date, [...(map.get(e.expense_date) ?? []), e]);
    return [...map.entries()].map(([date, items]) => ({ date, items, total: items.reduce((s, e) => s + e.amount, 0) }));
  }, [visible]);

  const filtered = Boolean(day || method || categoryId);
  const activeCategory = categories.find((c) => c.id === categoryId);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Expenses">
        <div className="glass flex h-11 items-center rounded-full">
          <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="flex h-full w-10 items-center justify-center rounded-full transition active:scale-[0.9] hover:bg-sunken">
            <ChevronLeft className="size-4" strokeWidth={2.4} aria-hidden />
          </button>
          <span className="min-w-[72px] text-center text-[13px] font-semibold" aria-live="polite">
            {format(parseISO(`${month}-01`), "MMM yyyy")}
          </span>
          <button
            type="button"
            onClick={() => shift(1)}
            disabled={month >= thisMonth}
            aria-label="Next month"
            className="flex h-full w-10 items-center justify-center rounded-full transition active:scale-[0.9] hover:bg-sunken disabled:opacity-30"
          >
            <ChevronRight className="size-4" strokeWidth={2.4} aria-hidden />
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        {/* Everything here also filters the list. Tablets show the calendar beside the other two.
            It sticks at 5.5rem, where it starts, or higher if its end would be under the dock. */}
        <div
          ref={trackHeight}
          className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:sticky lg:top-[min(5.5rem,calc(100dvh_-_var(--h,0px)_-_var(--dock-clear)_-_1rem))] lg:grid-cols-1"
        >
          {/* Neighbors, so each needs a key of its own. */}
          <CategoryStems
            key={`spent ${month}`}
            items={byCategory.map(({ category: { id, name, icon }, total }) => ({ id, name, icon, value: total }))}
            total={total}
            selected={categoryId}
            onSelect={setCategoryId}
          />
          <div className="min-w-0 md:max-lg:row-span-2 md:max-lg:*:h-full">
            <MonthCalendar key={month} month={month} today={today} totals={byDay} selected={day} onSelect={pickDay} />
          </div>
          {total > 0 && (
            <PaidWith
              key={`paid ${month}`}
              items={[...byMethod].map(([m, sum]) => ({ method: m, total: sum }))}
              total={total}
              selected={method}
              onSelect={setMethod}
            />
          )}
        </div>

        <div className="@container flex min-w-0 flex-col gap-4">
          {filtered && (
            <div className="flex flex-wrap items-center gap-2 lg:on-sky">
              {day && <FilterChip onClear={() => pickDay(null)}>{formatDayLabel(day, today)}</FilterChip>}
              {activeCategory && <FilterChip onClear={() => setCategoryId(null)}>{activeCategory.name}</FilterChip>}
              {method && <FilterChip onClear={() => setMethod(null)}>{paymentMethodLabel[method]}</FilterChip>}
              {/* A single day already shows its total. */}
              <span className="tabular ml-auto px-1 text-sm font-bold" aria-live="polite">
                {days.length > 1 && formatMoney(visible.reduce((s, e) => s + e.amount, 0))}
              </span>
            </div>
          )}

          {/* The key brings the list in again for every new month or filter. */}
          <div key={`${month} ${day} ${method} ${categoryId}`} className="rise-list flex min-w-0 flex-col gap-4">
            {days.length === 0 && (
              <Card>
                <EmptyState>No expenses here.</EmptyState>
                {filtered && (
                  <button type="button" onClick={clearFilters} className={cn(button.quiet, "-mt-6 mb-6 self-center")}>
                    Clear filters
                  </button>
                )}
              </Card>
            )}
            {/* On wide screens the first day is level with the header, and the next may be just below it. */}
            {days.map((d, i) => (
              <div key={d.date} className="flex flex-col gap-2">
                <div className={cn("flex justify-between px-1 text-[13px] font-semibold text-muted-foreground", i === 0 && "lg:on-sky")}>
                  <span className={cn(i > 0 && "lg:off-sky")}>{formatDayLabel(d.date, today)}</span>
                  <span className={cn("tabular", i > 0 && "lg:off-sky")}>{formatMoney(d.total)}</span>
                </div>
                {/* Two side by side where there is room. An odd one at the end takes the whole line. */}
                <section className="grid grid-cols-1 gap-2 @min-[600px]:grid-cols-2">
                  {d.items.map((e) => (
                    <EditEntryButton
                      key={e.id}
                      edit={editFromExpense(e)}
                      label={`Edit: ${e.note ?? e.category?.name ?? "Expense"} ${formatMoney(e.amount)}`}
                      className={cn(rowTile, "min-w-0 @min-[600px]:last:odd:col-span-2")}
                    >
                      <CategoryBadge name={e.category?.name} color={e.category?.color} icon={e.category?.icon} />
                      <RowText
                        waiting={e.waiting}
                        title={e.note ?? e.category?.name ?? "Other"}
                        // The category only when the title is a note, so it isn't said twice.
                        detail={[e.note && e.note !== e.category?.name && (e.category?.name ?? "Other"), paymentMethodLabel[e.payment_method], e.creditFrom?.name]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                      <RowAmount>{formatMoney(e.amount)}</RowAmount>
                    </EditEntryButton>
                  ))}
                </section>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
