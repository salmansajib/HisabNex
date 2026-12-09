import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";

import { AddContactButton } from "@/components/hisab/add-contact";
import { PageHeader } from "@/components/hisab/bits";
import { LedgerList } from "@/components/hisab/ledger-list";
import { getContactsWithBalances, getLedgerTotals, getToday } from "@/lib/data";
import { formatMoney } from "@/lib/format";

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
    <div className="flex flex-col gap-3.5">
      <PageHeader title="Ledger">
        <AddContactButton />
      </PageHeader>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="glass flex flex-col gap-1 rounded-[22px] px-4 py-3.5">
          <span className="text-xs font-semibold text-get">Owed to you</span>
          <span className="tabular text-[22px] font-bold tracking-tight">{formatMoney(totals.receivable)}</span>
          <span className="text-xs text-muted-foreground">by {totals.receivableCount} {totals.receivableCount === 1 ? "person" : "people"}</span>
        </div>
        <div className="glass flex flex-col gap-1 rounded-[22px] px-4 py-3.5">
          <span className="text-xs font-semibold text-give">You owe</span>
          <span className="tabular text-[22px] font-bold tracking-tight">{formatMoney(totals.payable)}</span>
          <span className="text-xs text-muted-foreground">to {totals.payableCount} {totals.payableCount === 1 ? "person" : "people"}</span>
        </div>
      </div>

      {/* useSearchParams() needs a Suspense boundary with Cache Components. */}
      <Suspense fallback={<div className="glass-card h-96 animate-pulse rounded-3xl" />}>
        <LedgerList contacts={contacts} today={today} />
      </Suspense>
    </div>
  );
}
