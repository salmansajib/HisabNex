import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { LedgerScreen } from "@/components/screens/ledger-screen";
import { getSnapshot, getToday } from "@/lib/data";

export const metadata: Metadata = { title: "Ledger" };

export default function LedgerPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LedgerContent />
    </Suspense>
  );
}

async function LedgerContent() {
  const [snapshot, today] = await Promise.all([getSnapshot(), getToday()]);
  return <LedgerScreen snapshot={snapshot} today={today} />;
}
