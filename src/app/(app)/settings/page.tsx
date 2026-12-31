import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";

import { AccountCard, AccountCardSkeleton } from "@/components/auth/account-card";

import { Card, PageHeader } from "@/components/hisab/bits";
import { CategoryManager } from "@/components/hisab/category-manager";
import { ContactManager } from "@/components/hisab/contact-manager";
import { InstallCard } from "@/components/pwa/install-card";
import { ThemePicker } from "@/components/shell/theme-picker";
import { getSnapshot } from "@/lib/data";
import { contactsWithBalances } from "@/lib/data/derive";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const snapshot = await getSnapshot();
  const { categories, expenses } = snapshot;
  const contacts = contactsWithBalances(snapshot);
  const usage = (id: string) => {
    const used = expenses.filter((e) => e.category_id === id);
    return { expenseCount: used.length, expenseTotal: used.reduce((s, e) => s + e.amount, 0) };
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Settings" />

      {/* Wide screens: preferences on the left, the (long) contact list on the right. */}
      <div className="rise-list grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Account">
            <Suspense fallback={<AccountCardSkeleton />}>
              <AccountCard />
            </Suspense>
          </Card>

          <Card title="Color theme">
            <ThemePicker />
          </Card>

          <InstallCard />

          <Card title="Currency" action={<span className="text-sm text-muted-foreground">BDT (৳)</span>} />

          <Card title="Expense categories">
            <p className="-mt-2 text-xs text-muted-foreground">Tap one to rename it, change its icon or color, or delete it.</p>
            <CategoryManager categories={categories.map(({ id, name, color, icon }) => ({ id, name, color, icon, ...usage(id) }))} />
          </Card>
        </div>

        <Card title="Contacts">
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
        </Card>
      </div>
    </div>
  );
}
