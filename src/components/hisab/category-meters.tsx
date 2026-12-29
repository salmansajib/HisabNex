import { formatMoney, formatShare } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CategoryBadge } from "./bits";
import { ShareMeter } from "./share-meter";

export type CategoryMeter = { id: string; name: string; value: number; icon?: string | null; /** What is left after the others, so its line is neutral. */ rest?: boolean };

/** Spending by category, biggest first: a quiet icon, the amount, and its share as a hairline. */
export function CategoryMeters({ items, total }: { items: CategoryMeter[]; total: number }) {
  return (
    // A full list spreads out to fill the card; a short one stays together at the top.
    <ul className={cn("flex flex-1 flex-col gap-4 pt-1", items.length > 3 && "justify-between")}>
      {items.map((c) => (
        <li key={c.id} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CategoryBadge name={c.name} icon={c.icon} quiet />
            <span className="min-w-0 flex-1 truncate">{c.name}</span>
            <span className="tabular shrink-0 font-bold">{formatMoney(c.value)}</span>
            <span className="tabular w-9 shrink-0 text-right text-xs text-muted-foreground">{formatShare(c.value / total)}</span>
          </div>
          <ShareMeter share={c.value / total} rest={c.rest} />
        </li>
      ))}
    </ul>
  );
}
