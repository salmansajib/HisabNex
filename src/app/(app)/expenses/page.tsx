import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";

import { ExpensesView } from "@/components/hisab/expenses-view";
import { getCategories, getExpenses, getToday } from "@/lib/data";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExpensesContent />
    </Suspense>
  );
}

async function ExpensesContent() {
  const [expenses, categories, today] = await Promise.all([getExpenses(), getCategories(), getToday()]);
  return <ExpensesView expenses={expenses} categories={categories} today={today} />;
}
