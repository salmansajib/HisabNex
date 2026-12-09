import type { Metadata } from "next";
import { Database, Tags, Users } from "lucide-react";

import { PageHeader } from "@/components/hisab/bits";
import { CategoryManager } from "@/components/hisab/category-manager";
import { ContactManager } from "@/components/hisab/contact-manager";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { getCategories, getContactsWithBalances, getExpenses } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [categories, contacts, expenses] = await Promise.all([getCategories(), getContactsWithBalances(), getExpenses()]);
  const usage = (id: string) => {
    const used = expenses.filter((e) => e.category_id === id);
    return { expenseCount: used.length, expenseTotal: used.reduce((s, e) => s + e.amount, 0) };
  };

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <PageHeader title="Settings" />

      {/* Wide screens: preferences on the left, the (long) contact list on the right. */}
      <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="glass flex flex-col gap-3 rounded-[28px] p-5">
            <h2 className="text-sm font-bold">Appearance</h2>
            <ThemeToggle />
            <p className="text-xs text-muted-foreground">
              System follows your device. Glass turns solid when “Reduce transparency” is on.
            </p>
          </section>

          <section className="glass-card flex flex-col gap-1 rounded-3xl px-5 py-2">
            <div className="flex h-14 items-center justify-between border-b border-border">
              <span className="text-sm font-semibold">Currency</span>
              <span className="text-sm text-muted-foreground">BDT (৳)</span>
            </div>
            <div className="flex flex-col gap-3 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Tags className="size-4" aria-hidden /> Expense categories
              </span>
              <span className="-mt-1.5 text-xs text-muted-foreground">Tap one to rename, recolor or delete it.</span>
              <CategoryManager categories={categories.map(({ id, name, color }) => ({ id, name, color, ...usage(id) }))} />
            </div>
          </section>

          <section className="glass-card flex items-start gap-3 rounded-3xl p-5">
            <Database className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-bold">Demo mode</h2>
              <p className="text-[13px] text-muted-foreground">
                You’re seeing sample data. Changes are kept until the server restarts, then everything resets until
                Supabase is connected.
              </p>
            </div>
          </section>
        </div>

        <section className="glass-card flex min-w-0 flex-col gap-3 rounded-3xl px-5 py-4">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Users className="size-4" aria-hidden /> Contacts
          </span>
          <ContactManager
            contacts={contacts.map(({ id, name, phone, note, balance, entryCount, purchaseCount }) => ({
              id,
              name,
              phone,
              note,
              balance,
              entryCount,
              purchaseCount,
            }))}
          />
        </section>
      </div>
    </div>
  );
}
