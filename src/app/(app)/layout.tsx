import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet";
import { Sidebar } from "@/components/shell/sidebar";
import { TabBar } from "@/components/shell/tab-bar";
import { getCategories, getContactsWithBalances, getToday } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [contacts, categories, today] = await Promise.all([
    getContactsWithBalances(),
    getCategories(),
    getToday(),
  ]);

  return (
    <QuickAddProvider
      today={today}
      contacts={contacts.map(({ id, name, balance }) => ({ id, name, balance }))}
      categories={categories.map(({ id, name, color }) => ({ id, name, color }))}
    >
      <div aria-hidden className="app-backdrop fixed inset-0 -z-10" />
      {/* Backdrop stays full-bleed; the shell itself is capped at 1440px and centered. */}
      <div className="mx-auto flex w-full max-w-[1440px] md:gap-8 md:p-4">
        <Sidebar />
        <main className="min-w-0 flex-1 px-5 pt-6 pb-36 md:px-0 md:pt-4 md:pr-4 md:pb-8">{children}</main>
      </div>
      <TabBar />
      <QuickAddSheet />
    </QuickAddProvider>
  );
}
