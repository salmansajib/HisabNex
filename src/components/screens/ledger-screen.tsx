import { Suspense } from "react";

import { AddContactButton } from "@/components/hisab/add-contact";
import { BalanceTile, PageHeader } from "@/components/hisab/bits";
import { LedgerList } from "@/components/hisab/ledger-list";
import { contactsWithBalances, ledgerTotals, type Snapshot } from "@/lib/data/derive";

/** Ledger: both totals and everyone's balance. */
export function LedgerScreen({ snapshot, today }: { snapshot: Snapshot; today: string }) {
  const contacts = contactsWithBalances(snapshot);
  const totals = ledgerTotals(snapshot);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Ledger">
        <AddContactButton />
      </PageHeader>

      <div className="grid grid-cols-2 gap-2 md:gap-4">
        <BalanceTile kind="get" amount={totals.receivable} people={totals.receivableCount} />
        <BalanceTile kind="give" amount={totals.payable} people={totals.payableCount} />
      </div>

      {/* useSearchParams() needs a Suspense boundary with Cache Components. */}
      <Suspense fallback={<div className="glass h-96 animate-pulse rounded-xl" />}>
        <LedgerList contacts={contacts} totals={totals} today={today} />
      </Suspense>
    </div>
  );
}
