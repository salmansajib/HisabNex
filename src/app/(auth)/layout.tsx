import { Suspense } from "react";

/** Centered glass card on the app backdrop, for sign-in and sign-up. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div aria-hidden className="app-backdrop fixed inset-0 -z-10" />
      <main className="flex min-h-dvh items-center justify-center px-5 py-10">
        <div className="glass flex w-full max-w-sm flex-col gap-6 rounded-[28px] p-6 sm:p-7">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-base font-bold text-primary-foreground">
              ৳
            </span>
            <span className="text-lg font-bold tracking-tight">HisabNex</span>
          </div>
          {/* The form reads ?next= with useSearchParams(), which needs a boundary with Cache Components. */}
          <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-muted" />}>{children}</Suspense>
        </div>
      </main>
    </>
  );
}
