import Link from "next/link";

import type { ContactWithBalance } from "@/lib/data";
import { formatMoney, formatShare, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ShareMeter } from "./share-meter";

/**
 * A person or shop on Ledger: the balance, and its share of everything on the same side.
 * Opens their statement. `total` is that side's sum, so every card is on one scale.
 */
export function ContactCard({ contact, total, today }: { contact: ContactWithBalance; total: number; today: string }) {
  const { id, name, balance, lastEntry } = contact;
  const amount = formatMoney(balance);
  const get = balance > 0;
  const share = total > 0 ? Math.abs(balance) / total : 0;
  // Someone who is the whole side has no share worth showing. Compared to the paisa, since sums can be a hair off.
  const shared = balance !== 0 && total - Math.abs(balance) >= 0.005;
  return (
    <Link
      href={`/ledger/${id}`}
      className="glass-card flex min-w-0 rounded-xl p-4 transition active:scale-[0.985] hover:border-line-strong/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="@container flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-semibold">{name}</span>
          {/* A narrow card needs the room for the name. */}
          <span className="hidden shrink-0 text-xs text-muted-foreground @[180px]:inline">
            {lastEntry ? formatShortDate(lastEntry.entry_date, today) : "No entries"}
          </span>
        </span>
        {/* Sized by the card's width, and smaller for long amounts, so any amount fits on one line. The line's height stays, so the cards line up. */}
        <span
          className="tabular mt-3 leading-9 font-medium tracking-[-0.035em] whitespace-nowrap"
          style={{ fontSize: `clamp(15px, ${Math.round(150 / amount.length)}cqi, 30px)` }}
        >
          <span className="mr-[0.1em] inline-block -translate-y-[0.5em] text-[0.5em] leading-none text-muted-foreground">৳</span>
          {amount.replace("৳", "")}
        </span>
        {/* The space stays without a line, so the labels in a row line up. */}
        <span className="mt-3 mb-2.5 block h-2">
          {shared && <ShareMeter share={share} tone={get ? "get" : "give"} />}
        </span>
        <span className="flex items-center justify-between gap-2 text-xs">
          <span className={cn(get ? "text-get" : balance < 0 ? "text-give" : "text-muted-foreground")}>
            {get ? "Owes you" : balance < 0 ? "You owe" : "All settled"}
          </span>
          {shared && (
            <span className="tabular text-muted-foreground">
              {/* Never "100%" while someone else is on this side too. */}
              {share > 0.99 ? "99%" : formatShare(share)}
              <span className="sr-only"> of everything {get ? "owed to you" : "you owe"}</span>
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
