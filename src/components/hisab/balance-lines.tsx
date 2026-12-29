import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** How the parts of a row light up. */
const LIT = "transition duration-250 ease-glide";

/**
 * People with their balances as lines from a shared middle: to the left when they owe you, to
 * the right when you owe them, the same sides as in the net position card. The longest line is
 * the biggest balance, and the lines have the only color.
 *
 * The line sits under the name in a narrow card, and between the name and the amount in a wide one.
 *
 * Pointing at a row, or reaching it with the keyboard, lights its line instead of filling the row.
 */
export function BalanceLines({ items }: { items: { id: string; name: string; balance: number }[] }) {
  const most = Math.max(...items.map((c) => Math.abs(c.balance)));
  return (
    <div className="@container flex flex-1 flex-col">
      {/* Wide, every row shares the list's columns, so the middles line up. A full list spreads out to fill the card. */}
      <ul
        className={cn(
          "-mx-2 flex flex-1 flex-col @xl:grid @xl:flex-none @xl:grid-cols-[fit-content(14rem)_minmax(0,1fr)_auto] @xl:gap-x-6",
          items.length > 3 && "justify-between",
        )}
      >
        {items.map((c) => (
          <li key={c.id} className="@xl:col-span-3 @xl:grid @xl:grid-cols-subgrid">
            <Link
              href={`/ledger/${c.id}`}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg px-2 py-2 transition active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-primary @xl:col-span-3 @xl:h-12 @xl:grid-cols-subgrid @xl:py-0"
            >
              {/* The arrow's room is always kept, so nothing moves when it appears. */}
              <span className="flex min-w-0 items-center gap-1">
                <span className="truncate text-sm font-semibold">{c.name}</span>
                <ChevronRight
                  aria-hidden
                  className={cn(LIT, "size-3.5 shrink-0 -translate-x-1.5 text-muted-foreground opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100")}
                />
              </span>
              <span className="flex items-baseline justify-end gap-2 @xl:col-start-3">
                <span className="text-xs text-muted-foreground">{c.balance > 0 ? "Owes you" : "You owe"}</span>
                <span
                  className={cn(
                    "tabular text-sm font-bold transition-colors duration-250",
                    c.balance > 0 ? "group-hover:text-get group-focus-visible:text-get" : "group-hover:text-give group-focus-visible:text-give",
                  )}
                >
                  {formatMoney(c.balance)}
                </span>
              </span>
              <Line share={Math.abs(c.balance) / most} left={c.balance > 0} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Even the smallest balance is long enough to show its side. */
function Line({ share, left }: { share: number; left: boolean }) {
  return (
    <span aria-hidden className="relative col-span-2 h-3 @xl:col-span-1 @xl:col-start-2 @xl:row-start-1">
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong/35" />
      {/* One half, starting at the middle. The left one is the same, mirrored. */}
      <span className={cn("draw absolute inset-y-0 left-1/2 w-1/2", left && "left-0 -scale-x-100", left ? "text-get-mark" : "text-give-mark")}>
        <span className="absolute inset-y-0 left-0" style={{ width: `max(12px, ${Math.round(share * 10000) / 100}%)` }}>
          <span className={cn(LIT, "absolute inset-x-0 top-[5px] h-0.5 rounded-full bg-current group-hover:scale-y-175 group-focus-visible:scale-y-175")} />
          <span className={cn(LIT, "absolute top-[-3px] right-[-5px] size-4.5 scale-40 rounded-full bg-current opacity-0 group-hover:scale-100 group-hover:opacity-25 group-focus-visible:scale-100 group-focus-visible:opacity-25")} />
          <span className={cn(LIT, "absolute top-0.5 right-0 size-2 rounded-full bg-current group-hover:scale-125 group-focus-visible:scale-125")} />
        </span>
      </span>
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line-strong" />
    </span>
  );
}
