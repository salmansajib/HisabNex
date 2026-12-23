import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import type { ActivityItem } from "@/lib/data";
import { editFromExpense, editFromLedger } from "@/lib/entry-edit";
import { formatMoney, formatShortDate, ledgerEntryLabel, paymentMethodLabel } from "@/lib/format";
import { rowInCard } from "@/lib/ui";
import { CategoryBadge, ContactAvatar, RowAmount, RowText } from "./bits";

export function ActivityRow({ item, today }: { item: ActivityItem; today: string }) {
  if (item.kind === "ledger") {
    const { entry, contact } = item;
    const gave = entry.type === "gave";
    const tone = entry.purchase ? undefined : gave ? "give" : "get";
    return (
      <EditEntryButton
        edit={editFromLedger(entry)}
        label={`Edit: ${ledgerEntryLabel(entry)} ${formatMoney(entry.amount)}, ${contact.name}`}
        className={rowInCard}
      >
        <ContactAvatar id={contact.id} name={contact.name} />
        <RowText
          title={contact.name}
          detail={[ledgerEntryLabel(entry), entry.purchase?.note, formatShortDate(entry.entry_date, today)].filter(Boolean).join(" · ")}
        />
        <RowAmount tone={tone}>{formatMoney(entry.amount)}</RowAmount>
      </EditEntryButton>
    );
  }

  const { expense } = item;
  const cat = expense.category;
  return (
    <EditEntryButton
      edit={editFromExpense(expense)}
      label={`Edit: ${expense.note ?? cat?.name ?? "Expense"} ${formatMoney(expense.amount)}`}
      className={rowInCard}
    >
      <CategoryBadge name={cat?.name} color={cat?.color} />
      <RowText
        title={expense.note ?? cat?.name ?? "Expense"}
        detail={[cat?.name ?? "Other", paymentMethodLabel[expense.payment_method], formatShortDate(expense.expense_date, today)].join(" · ")}
      />
      <RowAmount>{formatMoney(expense.amount, { sign: "minus" })}</RowAmount>
    </EditEntryButton>
  );
}
