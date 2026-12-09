"use client";

import { addMonths, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

import { Reveal } from "@/components/motion/reveal";
import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import type { ExpenseCategory, ExpenseWithCategory } from "@/lib/data";
import { editFromExpense } from "@/lib/entry-edit";
import { formatDayLabel, formatMoney, paymentMethodLabel } from "@/lib/format";
import type { PaymentMethod } from "@/types/database";
import { Donut, InitialsBadge } from "./bits";

const METHODS: (PaymentMethod | "all")[] = ["all", "cash", "card", "mobile_wallet", "bank", "credit"];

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
  const [method, setMethod] = useState<PaymentMethod | "all">("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const shift = (n: number) => {
    setMonth(format(addMonths(parseISO(`${month}-01`), n), "yyyy-MM"));
    setCategoryId(null);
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

  const visible = inMonth.filter(
    (e) => (method === "all" || e.payment_method === method) && (!categoryId || e.category_id === categoryId),
  );

  const days = useMemo(() => {
    const map = new Map<string, ExpenseWithCategory[]>();
    for (const e of visible) map.set(e.expense_date, [...(map.get(e.expense_date) ?? []), e]);
    return [...map.entries()].map(([date, items]) => ({ date, items, total: items.reduce((s, e) => s + e.amount, 0) }));
  }, [visible]);

  const activeCategory = categories.find((c) => c.id === categoryId);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight">Expenses</h1>
        <div className="glass flex h-10 items-center rounded-full">
          <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="flex h-10 w-9 items-center justify-center">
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
            className="flex h-10 w-9 items-center justify-center disabled:opacity-30"
          >
            <ChevronRight className="size-4" strokeWidth={2.4} aria-hidden />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[360px_minmax(0,1fr)] md:items-start md:gap-5">
        <div className="flex min-w-0 flex-col gap-3.5 md:sticky md:top-8">
          <section className="glass flex items-center gap-5 rounded-[28px] p-[18px]">
            <Donut
              segments={byCategory.map((c) => ({ value: c.total, color: c.category.color ?? "#737373", label: c.category.name }))}
              label="Spending by category"
            >
              <span className="text-[11px] font-semibold text-muted-foreground">Spent</span>
              <span className="tabular text-[15px] font-bold tracking-tight">{formatMoney(total)}</span>
            </Donut>
            <ul className="flex min-w-0 flex-1 flex-col gap-1">
              {byCategory.length === 0 && <li className="text-sm text-muted-foreground">Nothing spent.</li>}
              {byCategory.slice(0, 5).map((c) => {
                const on = categoryId === c.category.id;
                return (
                  <li key={c.category.id}>
                    <button
                      type="button"
                      onClick={() => setCategoryId(on ? null : c.category.id)}
                      aria-pressed={on}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] transition-colors hover:bg-muted",
                        on && "bg-muted",
                        categoryId && !on && "opacity-50",
                      )}
                    >
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.category.color ?? undefined }} aria-hidden />
                      <span className="flex-1 truncate text-left font-medium">{c.category.name}</span>
                      <span className="tabular shrink-0 font-bold">{formatMoney(c.total)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                aria-pressed={method === m}
                className={cn(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold",
                  method === m ? "bg-primary text-primary-foreground" : "glass",
                )}
              >
                {m === "all" ? "All" : paymentMethodLabel[m]}
              </button>
            ))}
            {activeCategory && (
              <button
                type="button"
                onClick={() => setCategoryId(null)}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-[13px] font-semibold"
              >
                {activeCategory.name}
                <X className="size-3.5" aria-label="Clear category filter" />
              </button>
            )}
          </div>
        </div>

        <Reveal className="flex min-w-0 flex-col gap-4" deps={[month, method, categoryId]} stagger={0.05}>
          {days.length === 0 && (
            <p data-reveal className="glass-card rounded-3xl py-12 text-center text-sm text-muted-foreground">
              No expenses here.
            </p>
          )}
          {days.map((d) => (
            <div key={d.date} data-reveal className="flex flex-col gap-2">
              <div className="flex justify-between px-1.5 text-[13px] font-semibold text-muted-foreground">
                <span>{formatDayLabel(d.date, today)}</span>
                <span className="tabular">{formatMoney(d.total)}</span>
              </div>
              <section className="glass-card rounded-[22px] px-3.5 py-0.5">
                {d.items.map((e) => (
                  <EditEntryButton
                    key={e.id}
                    edit={editFromExpense(e)}
                    reveal={false}
                    label={`Edit: ${e.note ?? e.category?.name ?? "Expense"} ${formatMoney(e.amount)}`}
                    className="flex h-[60px] items-center gap-3 border-b border-border last:border-b-0"
                  >
                    <InitialsBadge
                      label={(e.category?.name ?? "Other").slice(0, 2)}
                      color={e.category?.color ?? "#737373"}
                      shape="square"
                      size={38}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">{e.note ?? e.category?.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {e.category?.name ?? "Other"} · {paymentMethodLabel[e.payment_method]}
                        {e.creditFrom ? ` · ${e.creditFrom.name}` : ""}
                      </span>
                    </div>
                    <span className="tabular shrink-0 text-sm font-bold">{formatMoney(e.amount)}</span>
                  </EditEntryButton>
                ))}
              </section>
            </div>
          ))}
        </Reveal>
      </div>
    </div>
  );
}
