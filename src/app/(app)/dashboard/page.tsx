import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { ActivityRow } from "@/components/hisab/activity-row";
import { Amount, ContactAvatar, Donut, PageHeader } from "@/components/hisab/bits";
import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { Reveal } from "@/components/motion/reveal";
import { QuickActions } from "@/components/quick-add/quick-actions";
import { ThemeSwitchButton } from "@/components/shell/theme-toggle";
import {
  getCategoryTotals,
  getContactsWithBalances,
  getExpenses,
  getLedgerTotals,
  getRecentActivity,
  getToday,
} from "@/lib/data";
import { formatMoney, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Home" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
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
const LONG_DATE = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** A flat card with a small header: title on the left, one action on the right. */
function Card({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section data-reveal className={cn("flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4", className)}>
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-[13px] font-semibold text-primary hover:underline underline-offset-4">
      {children}
    </Link>
  );
}

async function DashboardContent() {
  const today = await getToday();
  const month = today.slice(0, 7);
  const [totals, categoryTotals, activity, contacts, expenses] = await Promise.all([
    getLedgerTotals(),
    getCategoryTotals(month),
    getRecentActivity(5),
    getContactsWithBalances(),
    getExpenses(),
  ]);

  const net = totals.receivable - totals.payable;
  const owesYou = contacts.filter((c) => c.balance > 0).length;
  const youOwe = contacts.filter((c) => c.balance < 0).length;
  const topBalances = contacts
    .filter((c) => c.balance !== 0)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
    .slice(0, 5);

  // Spending by category this month: the top four, the rest as "Other".
  const spent = categoryTotals.reduce((s, c) => s + c.total, 0);
  const top = categoryTotals.slice(0, 4);
  const rest = categoryTotals.slice(4).reduce((s, c) => s + c.total, 0);
  const segments = [
    ...top.map((c) => ({ value: c.total, color: c.category.color ?? "#737373", label: c.category.name })),
    ...(rest ? [{ value: rest, color: "#9ca3af", label: "Other" }] : []),
  ];

  // Spending over the last seven days, today last.
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(today, 6 - i);
    const total = expenses.filter((e) => e.expense_date === date).reduce((s, e) => s + e.amount, 0);
    return { date, total, day: WEEKDAY.format(new Date(`${date}T00:00:00Z`)) };
  });
  const weekTotal = week.reduce((s, d) => s + d.total, 0);
  const weekMax = Math.max(...week.map((d) => d.total));
  const peak = week.find((d) => d.total === weekMax && weekMax > 0);

  return (
    <Reveal className="flex flex-col gap-4 md:gap-5">
      <div data-reveal>
        <PageHeader eyebrow={LONG_DATE.format(new Date(`${today}T00:00:00Z`))} title="Overview">
          <ThemeSwitchButton className="md:hidden" />
        </PageHeader>
      </div>

      <div data-reveal className="md:hidden">
        <QuickActions />
      </div>

      {/* Row 1: position, recent activity, this week */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title="Net position" action={<span className="rounded-full bg-sunken px-3 py-1 text-xs font-semibold">{formatMonth(month).split(" ")[0]}</span>}>
          <div className="flex flex-col gap-1">
            <Amount value={net} className="text-[40px] leading-[44px] font-extrabold tracking-tight" />
            <span className="text-[13px] text-muted-foreground">
              {net >= 0 ? "People owe you more than you owe them" : "You owe more than people owe you"}
            </span>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Link href="/ledger?filter=get" className="flex flex-col gap-1 rounded-lg bg-get-soft px-3.5 py-3">
              <span className="flex items-center gap-1 text-xs font-semibold text-get">
                <ArrowDownLeft className="size-3.5" strokeWidth={2.5} aria-hidden />
                Owed to you
              </span>
              <span className="tabular text-[19px] font-bold">{formatMoney(totals.receivable)}</span>
            </Link>
            <Link href="/ledger?filter=give" className="flex flex-col gap-1 rounded-lg bg-give-soft px-3.5 py-3">
              <span className="flex items-center gap-1 text-xs font-semibold text-give">
                <ArrowUpRight className="size-3.5" strokeWidth={2.5} aria-hidden />
                You owe
              </span>
              <span className="tabular text-[19px] font-bold">{formatMoney(totals.payable)}</span>
            </Link>
          </div>
        </Card>

        <Card title="Recent activity" action={<CardLink href="/ledger">View all</CardLink>}>
          {activity.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nothing yet. Add your first expense or ledger entry with Add entry.
            </p>
          ) : (
            <div className="-mx-2 flex flex-col">
              {activity.map((item) => (
                <ActivityRow key={item.kind === "ledger" ? item.entry.id : item.expense.id} item={item} today={today} />
              ))}
            </div>
          )}
        </Card>

        <Card title="Spending this week" action={<CardLink href="/expenses">Expenses</CardLink>} className="md:col-span-2 xl:col-span-1">
          <div className="flex flex-col gap-0.5">
            <span className="tabular text-2xl font-extrabold tracking-tight">{formatMoney(weekTotal)}</span>
            <span className="text-xs text-muted-foreground">
              {peak ? `Highest on ${peak.day} · ${formatMoney(peak.total)}` : "No spending in the last 7 days"}
            </span>
          </div>
          <div
            role="img"
            aria-label={peak ? `Spending by day over the last 7 days, highest on ${peak.day}` : "No spending in the last 7 days"}
            className="mt-auto flex h-44 items-end gap-2 pt-2"
          >
            {week.map((d) => {
              const h = weekMax > 0 ? Math.max((d.total / weekMax) * 100, d.total > 0 ? 6 : 3) : 3;
              const isPeak = d === peak;
              return (
                <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <div
                    className={cn("w-full rounded-md", isPeak ? "bg-brand-gradient" : "bg-sunken")}
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[11px] font-semibold text-muted-foreground">{d.day}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Row 2: balances, categories, top balances */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title="Balances" action={<CardLink href="/ledger">Ledger</CardLink>}>
          <Link href="/ledger?filter=get" className="flex flex-col gap-1.5 rounded-lg bg-get-soft px-3.5 py-3">
            <span className="flex items-center gap-1 text-xs font-semibold text-get">
              <ArrowDownLeft className="size-3.5" strokeWidth={2.5} aria-hidden />
              You&apos;ll get · {owesYou} {owesYou === 1 ? "person" : "people"}
            </span>
            <Amount value={totals.receivable} className="text-2xl font-extrabold tracking-tight" />
          </Link>
          <Link href="/ledger?filter=give" className="flex flex-col gap-1.5 rounded-lg bg-give-soft px-3.5 py-3">
            <span className="flex items-center gap-1 text-xs font-semibold text-give">
              <ArrowUpRight className="size-3.5" strokeWidth={2.5} aria-hidden />
              You&apos;ll give · {youOwe} {youOwe === 1 ? "person" : "people"}
            </span>
            <Amount value={totals.payable} className="text-2xl font-extrabold tracking-tight" />
          </Link>
        </Card>

        <Card title="Spending by category" action={<CardLink href="/expenses">Expenses</CardLink>}>
          {segments.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No expenses this month yet.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-5">
              <Donut segments={segments} size={140} thickness={16} label={`${formatMonth(month)} spending by category`}>
                <span className="text-xs font-semibold text-muted-foreground">{formatMonth(month).split(" ")[0]}</span>
                <span className="tabular text-lg font-extrabold">{formatMoney(spent)}</span>
              </Donut>
              <ul className="flex min-w-36 flex-1 flex-col gap-2">
                {segments.map((s) => (
                  <li key={s.label} className="flex items-center gap-2 text-[13px]">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="flex-1 truncate text-muted-foreground">{s.label}</span>
                    <span className="tabular font-bold">{formatMoney(s.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card title="Top balances" action={<CardLink href="/ledger">All contacts</CardLink>} className="md:col-span-2 xl:col-span-1">
          {topBalances.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Everyone is settled.</p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {topBalances.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/ledger/${c.id}`}
                    className="flex h-[52px] items-center gap-3 rounded-lg px-2 transition-colors hover:bg-sunken"
                  >
                    <ContactAvatar id={c.id} name={c.name} size={34} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.name}</span>
                    <span className="flex flex-col items-end">
                      <span className={cn("tabular text-sm font-bold", c.balance > 0 ? "text-get" : "text-give")}>
                        {formatMoney(c.balance)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{c.balance > 0 ? "Owes you" : "You owe"}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Reveal>
  );
}
