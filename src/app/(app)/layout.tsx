import { cookies } from "next/headers";
import { Suspense } from "react";

import { AccountCard, AccountCardSkeleton } from "@/components/auth/account-card";
import { IdleWatch } from "@/components/auth/idle-watch";
import { AppBanner } from "@/components/offline/app-banner";
import { OfflineSync } from "@/components/offline/offline-sync";
import { OpenQuickAddFromUrl } from "@/components/quick-add/open-from-url";
import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheetLoader } from "@/components/quick-add/quick-add-sheet-loader";
import { AccountProvider } from "@/components/shell/account-slot";
import { AppFrame } from "@/components/shell/app-frame";
import { Dock } from "@/components/shell/dock";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { getCurrentUser } from "@/lib/auth/user";
import { KEEP_COOKIE } from "@/lib/supabase/cookies";
import { getSnapshot, getToday } from "@/lib/data";
import { quickAddOptions } from "@/lib/data/derive";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the shell renders at once and the quick-add form reads this behind <Suspense>.
  const options = Promise.all([getSnapshot(), getToday()]).then(([snapshot, today]) => quickAddOptions(snapshot, today));

  return (
    <QuickAddProvider options={options}>
      <AccountProvider
        account={
          // Reads the session cookie, so it streams in behind its own boundary.
          <Suspense fallback={<AccountCardSkeleton compact />}>
            <AccountCard compact />
          </Suspense>
        }
      >
        <AppFrame>{children}</AppFrame>
      </AccountProvider>
      {/* Reads the address, which isn't known when a contact page is prerendered. */}
      <Suspense>
        <Dock />
      </Suspense>
      <QuickAddSheetLoader />
      <RefreshOnReturn />
      <Suspense>
        <OpenQuickAddFromUrl />
      </Suspense>
      <Suspense>
        <DeviceSession />
      </Suspense>
    </QuickAddProvider>
  );
}

/**
 * With "Keep me signed in" the device keeps a copy for use offline. Without it, it keeps
 * nothing and the screen is cleared after an hour. Reads the session, so it needs its own boundary.
 */
async function DeviceSession() {
  const user = await getCurrentUser();
  if (!user) return null;
  const keep = (await cookies()).has(KEEP_COOKIE);
  return (
    <>
      <OfflineSync userId={user.id} keep={keep} />
      <AppBanner userId={user.id} />
      {!keep && <IdleWatch />}
    </>
  );
}
