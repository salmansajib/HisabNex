import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import type { ActivityItem } from "@/lib/data";
import { editFromExpense, editFromLedger } from "@/lib/entry-edit";
import { formatMoney, formatShortDate, ledgerEntryLabel, paymentMethodLabel } from "@/lib/format";
import { ContactAvatar, InitialsBadge } from "./bits";

export function ActivityRow({ item, today }: { item: ActivityItem; today: string }) {
  if (item.kind === "ledger") {
    const { entry, contact } = item;
    const gave = entry.type === "gave";
    const tone = entry.purchase ? "" : gave ? "text-give" : "text-get";
    return (
      <EditEntryButton
        edit={editFromLedger(entry)}
        label={`Edit: ${ledgerEntryLabel(entry)} ${formatMoney(entry.amount)}, ${contact.name}`}
        className="flex h-[62px] w-full items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-sunken"
      >
        <ContactAvatar id={contact.id} name={contact.name} size={38} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold">{contact.name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {ledgerEntryLabel(entry)}
            {entry.purchase?.note ? ` · ${entry.purchase.note}` : ""} · {formatShortDate(entry.entry_date, today)}
          </span>
        </div>
        <span className={`tabular text-sm font-bold ${tone}`}>{formatMoney(entry.amount)}</span>
      </EditEntryButton>
    );
  }

  const { expense } = item;
  const cat = expense.category;
  return (
    <EditEntryButton
      edit={editFromExpense(expense)}
      label={`Edit: ${expense.note ?? cat?.name ?? "Expense"} ${formatMoney(expense.amount)}`}
      className="flex h-[62px] w-full items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-sunken"
    >
      <InitialsBadge label={(cat?.name ?? "Other").slice(0, 2)} color={cat?.color ?? "#737373"} shape="square" size={38} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-semibold">{expense.note ?? cat?.name ?? "Expense"}</span>
        <span className="truncate text-xs text-muted-foreground">
          {cat?.name ?? "Other"} · {paymentMethodLabel[expense.payment_method]} · {formatShortDate(expense.expense_date, today)}
        </span>
      </div>
      <span className="tabular text-sm font-bold">{formatMoney(expense.amount, { sign: "minus" })}</span>
    </EditEntryButton>
  );
}
