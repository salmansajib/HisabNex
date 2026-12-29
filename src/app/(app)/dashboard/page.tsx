import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActivityTimeline } from "@/components/hisab/activity-timeline";
import { BalanceLines } from "@/components/hisab/balance-lines";
import { Card, EmptyState } from "@/components/hisab/bits";
import { CategoryMeters } from "@/components/hisab/category-meters";
import { Greeting } from "@/components/hisab/greeting";
import { NetHero } from "@/components/hisab/net-hero";
import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { WeekChart } from "@/components/hisab/week-chart";
import { QuickActions } from "@/components/quick-add/quick-actions";
import { getCurrentUser } from "@/lib/auth/user";
import {
  getCategoryTotals,
  getContactsWithBalances,
  getCurrentHour,
  getExpenses,
  getLedgerTotals,
  getNetHistory,
  getRecentActivity,
  getToday,
} from "@/lib/data";
import { formatMoney, formatMonth } from "@/lib/format";

export const metadata: Metadata = { title: "Home" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton home />}>
      <DashboardContent />
    </Suspense>
  );
}

/** "2026-12-17" minus `days`, as "YYYY-MM-DD". Plain date maths in UTC, so no time zone shifts. */
function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const LONG_DATE = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground">
      {children}
    </Link>
  );
}

async function DashboardContent() {
  const today = await getToday();
  const month = today.slice(0, 7);
  const [totals, netHistory, categoryTotals, activity, contacts, expenses, user, hour] = await Promise.all([
    getLedgerTotals(),
    getNetHistory(14),
    getCategoryTotals(month),
    getRecentActivity(5),
    getContactsWithBalances(),
    getExpenses(),
    getCurrentUser(),
    getCurrentHour(),
  ]);

  const topBalances = contacts
    .filter((c) => c.balance !== 0)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
    .slice(0, 5);

  // Spending by category this month: the top four, then the rest. Two or more become one row,
  // which is not called "Other" because that is a real category.
  const spent = categoryTotals.reduce((s, c) => s + c.total, 0);
  const top = categoryTotals.filter((c) => c.category.name !== "Other").slice(0, 4);
  const rest = categoryTotals.filter((c) => !top.includes(c));
  const slices = [
    ...(rest.length === 1 ? [...top, ...rest] : top).map((c) => ({ id: c.category.id, value: c.total, name: c.category.name, icon: c.category.icon })),
    ...(rest.length > 1
      ? [{ id: "rest", value: rest.reduce((s, c) => s + c.total, 0), name: "Everything else", icon: "circle-ellipsis", rest: true }]
      : []),
  ];

  // Spending per day over the last two weeks, today last. The chart shows the second week and compares it with the first.
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = shiftDate(today, 13 - i);
    const items = expenses.filter((e) => e.expense_date === date);
    return {
      date,
      day: WEEKDAY.format(new Date(`${date}T00:00:00Z`)),
      total: items.reduce((s, e) => s + e.amount, 0),
      count: items.length,
    };
  });
  const previousTotal = days.slice(0, 7).reduce((s, d) => s + d.total, 0);
  const todayDate = new Date(`${today}T00:00:00Z`);

  return (
    <div className="flex flex-col gap-4">
      <Greeting
        name={user?.name ?? null}
        hour={hour}
        shortDate={SHORT_DATE.format(todayDate)}
        longDate={LONG_DATE.format(todayDate)}
      />

      {/* Row 1: position, this week. On phones the quick actions sit between them. */}
      <div className="rise-list grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <NetHero receivable={totals.receivable} payable={totals.payable} history={netHistory} today={today} />

        <div className="md:hidden">
          <QuickActions />
        </div>

        <Card title="Spending this week" action={<CardLink href="/expenses">See all</CardLink>} className="lg:col-span-2">
          <WeekChart days={days.slice(-7)} today={today} previousTotal={previousTotal} />
        </Card>
      </div>

      {/* Row 2: categories, recent activity, top balances */}
      <div className="rise-list grid gap-4 [--from:3] md:grid-cols-2 lg:grid-cols-3">
        <Card title={`Spent in ${formatMonth(month).split(" ")[0]}`} action={<span className="tabular text-[15px] font-bold">{formatMoney(spent)}</span>}>
          {slices.length === 0 ? (
            <EmptyState>No expenses this month yet.</EmptyState>
          ) : (
            <CategoryMeters items={slices} total={spent} />
          )}
        </Card>

        <Card title="Recent activity" action={<CardLink href="/ledger">See all</CardLink>}>
          {activity.length === 0 ? (
            <EmptyState>
              Nothing yet. Add your first expense or ledger entry with Add entry.
            </EmptyState>
          ) : (
            <ActivityTimeline items={activity} today={today} />
          )}
        </Card>

        <Card title="Top balances" action={<CardLink href="/ledger">See all</CardLink>} className="md:col-span-2 lg:col-span-1">
          {topBalances.length === 0 ? (
            <EmptyState>Everyone is settled.</EmptyState>
          ) : (
            <BalanceLines items={topBalances} />
          )}
        </Card>
      </div>
    </div>
  );
}
