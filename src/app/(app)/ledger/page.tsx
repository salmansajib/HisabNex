import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";

import { AddContactButton } from "@/components/hisab/add-contact";
import { BalanceTile, PageHeader } from "@/components/hisab/bits";
import { LedgerList } from "@/components/hisab/ledger-list";
import { getContactsWithBalances, getLedgerTotals, getToday } from "@/lib/data";

export const metadata: Metadata = { title: "Ledger" };

export default function LedgerPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LedgerContent />
    </Suspense>
  );
}

async function LedgerContent() {
  const [contacts, totals, today] = await Promise.all([getContactsWithBalances(), getLedgerTotals(), getToday()]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Ledger">
        <AddContactButton />
      </PageHeader>

      <div className="grid grid-cols-2 gap-2">
        <BalanceTile kind="get" amount={totals.receivable} people={totals.receivableCount} className="rounded-xl" />
        <BalanceTile kind="give" amount={totals.payable} people={totals.payableCount} className="rounded-xl" />
      </div>

      {/* useSearchParams() needs a Suspense boundary with Cache Components. */}
      <Suspense fallback={<div className="glass h-96 animate-pulse rounded-xl" />}>
        <LedgerList contacts={contacts} today={today} />
      </Suspense>
    </div>
  );
}
