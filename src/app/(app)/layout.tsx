import { Suspense } from "react";

import { AccountCard, AccountCardSkeleton } from "@/components/auth/account-card";
import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet";
import { Sidebar } from "@/components/shell/sidebar";
import { TabBar } from "@/components/shell/tab-bar";
import { getCategories, getContactsWithBalances, getToday } from "@/lib/data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the shell renders at once and the quick-add form reads this behind <Suspense>.
  const options = Promise.all([getContactsWithBalances(), getCategories(), getToday()]).then(
    ([contacts, categories, today]) => ({
      today,
      contacts: contacts.map(({ id, name, balance }) => ({ id, name, balance })),
      categories: categories.map(({ id, name, color }) => ({ id, name, color })),
    }),
  );

  return (
    <QuickAddProvider options={options}>
      <div aria-hidden className="app-backdrop fixed inset-0 -z-10" />
      {/* Backdrop stays full-bleed; the shell itself is capped at 1440px and centered. */}
      <div className="mx-auto flex w-full max-w-[1440px] md:gap-8 md:p-4">
        <Sidebar
          account={
            // Reads the session cookie, so it streams in behind its own boundary.
            <Suspense fallback={<AccountCardSkeleton />}>
              <AccountCard compact />
            </Suspense>
          }
        />
        <main className="min-w-0 flex-1 px-5 pt-6 pb-36 md:px-0 md:pt-4 md:pr-4 md:pb-8">{children}</main>
      </div>
      <TabBar />
      <QuickAddSheet />
    </QuickAddProvider>
  );
}
