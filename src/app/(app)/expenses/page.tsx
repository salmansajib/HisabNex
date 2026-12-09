import type { Metadata } from "next";

import { ExpensesView } from "@/components/hisab/expenses-view";
import { getCategories, getExpenses, getToday } from "@/lib/data";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const [expenses, categories, today] = await Promise.all([getExpenses(), getCategories(), getToday()]);
  return <ExpensesView expenses={expenses} categories={categories} today={today} />;
}
