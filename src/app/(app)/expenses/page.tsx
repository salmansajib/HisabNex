import type { Metadata } from "next";
import { Suspense } from "react";

import { ExpensesView } from "@/components/hisab/expenses-view";
import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { getSnapshot, getToday } from "@/lib/data";
import { allExpenses } from "@/lib/data/derive";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExpensesContent />
    </Suspense>
  );
}

async function ExpensesContent() {
  const [snapshot, today] = await Promise.all([getSnapshot(), getToday()]);
  return <ExpensesView expenses={allExpenses(snapshot)} categories={snapshot.categories} today={today} />;
}
