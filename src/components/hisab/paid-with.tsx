import { formatMoney, formatShare, paymentMethodLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database";

import { Card } from "./bits";
import { ShareMeter } from "./share-meter";

/** Spending by payment method, biggest first. Choosing one is a filter; choosing it again lets go. */
export function PaidWith({
  items,
  total,
  selected,
  onSelect,
}: {
  items: { method: PaymentMethod; total: number }[];
  total: number;
  selected: PaymentMethod | null;
  onSelect: (method: PaymentMethod | null) => void;
}) {
  return (
    <Card title="Paid with">
      <ul className="-mx-2 -my-1 flex flex-col">
        {items.map((m) => (
          <li key={m.method}>
            <button
              type="button"
              aria-pressed={m.method === selected}
              onClick={() => onSelect(m.method === selected ? null : m.method)}
              className={cn(
                "flex w-full flex-col gap-2 rounded-lg px-2 py-2 transition active:scale-[0.985] hover:bg-sunken focus-visible:outline-2 focus-visible:outline-primary",
                m.method === selected && "bg-muted",
                selected && m.method !== selected && "opacity-50",
              )}
            >
              <span className="flex w-full items-baseline gap-2 text-[13px]">
                <span className="min-w-0 flex-1 truncate text-left font-medium">{paymentMethodLabel[m.method]}</span>
                <span className="tabular shrink-0 font-bold">{formatMoney(m.total)}</span>
                <span className="tabular w-9 shrink-0 text-right text-xs font-semibold text-muted-foreground">
                  {formatShare(m.total / total)}
                </span>
              </span>
              <ShareMeter share={m.total / total} />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
