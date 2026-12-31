import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { OfflineBanner } from "@/components/pwa/offline-banner";

/** Centered glass card on the app backdrop, for sign-in. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div aria-hidden className="app-backdrop fixed inset-0 -z-10" />
      <main className="flex min-h-dvh items-center justify-center px-4 py-10">
        <div className="rise [--rise-from:1] glass-card flex w-full max-w-sm flex-col gap-6 rounded-xl p-6">
          <Logo className="text-[26px]" />
          {/* The form reads ?next= with useSearchParams(), which needs a boundary with Cache Components. */}
          <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-sunken" />}>{children}</Suspense>
        </div>
      </main>
      <OfflineBanner />
    </>
  );
}
