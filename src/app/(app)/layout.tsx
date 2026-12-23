import { Suspense } from "react";

import { AccountCard, AccountCardSkeleton } from "@/components/auth/account-card";
import { OpenQuickAddFromUrl } from "@/components/quick-add/open-from-url";
import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet";
import { Sidebar } from "@/components/shell/sidebar";
import { TabBar } from "@/components/shell/tab-bar";
import { TopBar } from "@/components/shell/top-bar";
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
      <div className="flex min-h-dvh">
        <Sidebar
          account={
            // Reads the session cookie, so it streams in behind its own boundary.
            <Suspense fallback={<AccountCardSkeleton compact />}>
              <AccountCard compact />
            </Suspense>
          }
        />
        <div className="flex min-w-0 flex-1 flex-col gap-5 px-5 pt-6 pb-36 md:px-8 md:pt-5 md:pb-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
            <TopBar />
            <main className="min-w-0">{children}</main>
          </div>
        </div>
      </div>
      <TabBar />
      <QuickAddSheet />
      <Suspense>
        <OpenQuickAddFromUrl />
      </Suspense>
    </QuickAddProvider>
  );
}
