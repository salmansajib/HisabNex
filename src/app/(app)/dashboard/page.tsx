import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { ActivityRow } from "@/components/hisab/activity-row";
import { Donut, PageHeader } from "@/components/hisab/bits";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { QuickActions } from "@/components/quick-add/quick-actions";
import { ThemeSwitchButton } from "@/components/shell/theme-toggle";
import { getCategoryTotals, getLedgerTotals, getRecentActivity, getToday } from "@/lib/data";
import { formatMoney, formatMonth } from "@/lib/format";

export const metadata: Metadata = { title: "Home" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const today = await getToday();
  const month = today.slice(0, 7);
  const [totals, categoryTotals, activity] = await Promise.all([
    getLedgerTotals(),
    getCategoryTotals(month),
    getRecentActivity(6),
  ]);

  const net = totals.receivable - totals.payable;
  const spent = categoryTotals.reduce((s, c) => s + c.total, 0);
  const top = categoryTotals.slice(0, 3);
  const rest = categoryTotals.slice(3).reduce((s, c) => s + c.total, 0);
  const segments = [
    ...top.map((c) => ({ value: c.total, color: c.category.color ?? "#737373", label: c.category.name })),
    ...(rest ? [{ value: rest, color: "#a855f7", label: "Other" }] : []),
  ];

  return (
    <Reveal className="flex flex-col gap-4 md:gap-5">
      <div data-reveal>
        <PageHeader eyebrow="Good evening" title="HisabNex">
          <ThemeSwitchButton className="md:hidden" />
        </PageHeader>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] md:gap-5">
        <section data-reveal className="glass flex flex-col gap-4 rounded-[28px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-muted-foreground">Net position</span>
            <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">{formatMonth(month).split(" ")[0]}</span>
          </div>
          <div className="flex flex-col gap-1">
            <CountUp value={net} className="tabular text-[40px] leading-[44px] font-bold tracking-tight" />
            <span className="text-[13px] text-muted-foreground">
              {net >= 0 ? "People owe you more than you owe them" : "You owe more than people owe you"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Link href="/ledger?filter=get" className="flex flex-col gap-1 rounded-[18px] bg-get-soft px-3.5 py-3">
              <span className="flex items-center gap-1 text-xs font-semibold text-get">
                <ArrowDownLeft className="size-3.5" strokeWidth={2.5} aria-hidden />
                Owed to you
              </span>
              <span className="tabular text-[19px] font-bold">{formatMoney(totals.receivable)}</span>
            </Link>
            <Link href="/ledger?filter=give" className="flex flex-col gap-1 rounded-[18px] bg-give-soft px-3.5 py-3">
              <span className="flex items-center gap-1 text-xs font-semibold text-give">
                <ArrowUpRight className="size-3.5" strokeWidth={2.5} aria-hidden />
                You owe
              </span>
              <span className="tabular text-[19px] font-bold">{formatMoney(totals.payable)}</span>
            </Link>
          </div>
        </section>

        <div className="flex flex-col gap-4 md:gap-5">
          <div data-reveal>
            <QuickActions />
          </div>
          <Link href="/expenses" data-reveal className="glass-card flex flex-1 items-center gap-5 rounded-3xl p-4">
            <Donut segments={segments} size={96} thickness={12} label="This month’s spending by category" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Spent this month</span>
              <span className="tabular text-2xl font-bold tracking-tight">{formatMoney(spent)}</span>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {top.map((c) => (
                  <span key={c.category.id} className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: c.category.color ?? undefined }} aria-hidden />
                    {c.category.name} {Math.round(c.share * 100)}%
                  </span>
                ))}
              </div>
            </div>
          </Link>
        </div>
      </div>

      <div data-reveal className="flex items-baseline justify-between px-1 pt-1">
        <h2 className="text-base font-bold">Recent activity</h2>
        <Link href="/ledger" className="text-[13px] font-semibold text-primary">
          See all
        </Link>
      </div>
      <section className="glass-card rounded-3xl px-3.5 py-1">
        {activity.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nothing yet. Add your first expense or ledger entry with New entry.
          </p>
        )}
        {activity.map((item) => (
          <ActivityRow key={item.kind === "ledger" ? item.entry.id : item.expense.id} item={item} today={today} />
        ))}
      </section>
    </Reveal>
  );
}
