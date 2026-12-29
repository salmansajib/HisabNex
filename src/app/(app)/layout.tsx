import { cookies } from "next/headers";
import { Suspense } from "react";

import { AccountCard, AccountCardSkeleton } from "@/components/auth/account-card";
import { IdleWatch } from "@/components/auth/idle-watch";
import { OpenQuickAddFromUrl } from "@/components/quick-add/open-from-url";
import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet";
import { Sidebar } from "@/components/shell/sidebar";
import { TabBar } from "@/components/shell/tab-bar";
import { KEEP_COOKIE } from "@/lib/supabase/cookies";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCategories, getContactsWithBalances, getToday } from "@/lib/data";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the shell renders at once and the quick-add form reads this behind <Suspense>.
  const options = Promise.all([getContactsWithBalances(), getCategories(), getToday()]).then(
    ([contacts, categories, today]) => ({
      today,
      contacts: contacts.map(({ id, name, balance }) => ({ id, name, balance })),
      categories: categories.map(({ id, name, color, icon }) => ({ id, name, color, icon })),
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
        <div className="min-w-0 flex-1 px-4 pt-6 pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)] md:px-8 md:pt-8 md:pb-8">
          <main className="mx-auto w-full max-w-[1440px] min-w-0">{children}</main>
        </div>
      </div>
      <TabBar />
      <QuickAddSheet />
      <Suspense>
        <OpenQuickAddFromUrl />
      </Suspense>
      <Suspense>
        <IdleWatchIfShort />
      </Suspense>
    </QuickAddProvider>
  );
}

/** Reads a cookie, so it needs its own boundary. */
async function IdleWatchIfShort() {
  if (!isSupabaseConfigured || (await cookies()).has(KEEP_COOKIE)) return null;
  return <IdleWatch />;
}
