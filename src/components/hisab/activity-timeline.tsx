import { ArrowDownLeft, ArrowUpRight, ShoppingBag, Wallet } from "lucide-react";

import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import type { ActivityItem } from "@/lib/data";
import { editFromExpense, editFromLedger } from "@/lib/entry-edit";
import { formatMoney, formatShortDate, ledgerEntryTitle, paymentMethodLabel } from "@/lib/format";
import { rowInCard } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { RowAmount, RowText } from "./bits";

/** What an item says. The icons are the ones the add buttons use for the same kinds of entry. */
function describe(item: ActivityItem) {
  if (item.kind === "ledger") {
    const { entry, contact } = item;
    return {
      id: entry.id,
      edit: editFromLedger(entry),
      icon: entry.purchase ? ShoppingBag : entry.type === "gave" ? ArrowUpRight : ArrowDownLeft,
      title: ledgerEntryTitle(entry, contact.name),
      details: entry.purchase ? [paymentMethodLabel.credit, entry.purchase.note] : [],
      amount: entry.amount,
      waiting: entry.waiting,
    };
  }
  const { expense } = item;
  const category = expense.category?.name ?? "Other";
  return {
    id: expense.id,
    edit: editFromExpense(expense),
    icon: Wallet,
    title: expense.note ?? (category === "Other" ? "Other expense" : `Spent on ${category}`),
    details: [paymentMethodLabel[expense.payment_method], expense.note && category],
    amount: expense.amount,
    waiting: expense.waiting,
  };
}

/**
 * The latest entries on one line, newest first and lit. Each reads as a sentence, so the
 * amounts stay neutral: paying someone back is not "you owe".
 */
export function ActivityTimeline({ items, today }: { items: ActivityItem[]; today: string }) {
  return (
    <ol className="-mx-2 flex flex-col">
      {items.map((item, i) => {
        const { id, edit, icon: Icon, title, details, amount, waiting } = describe(item);
        return (
          <li key={id} className="relative">
            <EditEntryButton edit={edit} label={`Edit: ${title}, ${formatMoney(amount)}`} className={rowInCard}>
              <span
                aria-hidden
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  i === 0 ? "bg-brand-gradient" : "border border-(--glass-line) bg-sunken text-muted-foreground",
                )}
              >
                <Icon className="size-4" strokeWidth={2.2} />
              </span>
              <RowText waiting={waiting} title={title} detail={[formatShortDate(item.date, today), ...details].filter(Boolean).join(" · ")} />
              <RowAmount>{formatMoney(amount)}</RowAmount>
            </EditEntryButton>
            {/* From this icon to the next one. */}
            {i < items.length - 1 && (
              <span aria-hidden className="pointer-events-none absolute top-[calc(50%+1rem)] left-6 h-[calc(100%-2rem)] w-px -translate-x-1/2 bg-line-strong/50" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
