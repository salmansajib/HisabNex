import Link from "next/link";

import type { ContactWithBalance } from "@/lib/data";
import { formatMoney, formatShortDate, ledgerEntryLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ContactAvatar } from "./bits";

/** A person or shop on Ledger: the balance, the latest entry, and how the balance got there. Opens their statement. */
export function ContactCard({ contact, history, today }: { contact: ContactWithBalance; history: number[]; today: string }) {
  const { id, name, balance, lastEntry } = contact;
  const amount = formatMoney(balance);
  return (
    <Link
      href={`/ledger/${id}`}
      className="glass-card flex min-w-0 rounded-xl p-4 transition active:scale-[0.985] hover:border-line-strong/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="@container min-w-0 flex-1">
        {/* The graph sits under the text, or beside it when the card is alone in a wide row. */}
        <span className="flex flex-col gap-4 @[440px]:flex-row @[440px]:items-end">
          <span className="flex min-w-0 flex-col @[440px]:flex-1">
            <span className="flex items-center gap-3">
              {/* A narrow card needs the room for the name. */}
              <span className="hidden @[180px]:block">
                <ContactAvatar id={id} name={name} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold">{name}</span>
                <span className={cn("text-xs", balance > 0 ? "text-get" : balance < 0 ? "text-give" : "text-muted-foreground")}>
                  {balance > 0 ? "Owes you" : balance < 0 ? "You owe" : "All settled"}
                </span>
              </span>
            </span>
            {/* Sized by the card's width, and smaller for long amounts, so any amount fits on one line. The line's height stays, so the graphs line up. */}
            <span
              className="tabular mt-3 leading-9 font-medium tracking-[-0.035em] whitespace-nowrap"
              style={{ fontSize: `clamp(15px, ${Math.round(150 / amount.length)}cqi, 30px)` }}
            >
              <span className="mr-[0.1em] inline-block -translate-y-[0.5em] text-[0.5em] leading-none text-muted-foreground">৳</span>
              {amount.replace("৳", "")}
            </span>
            <span className="mt-0.5 truncate text-xs text-muted-foreground">
              {lastEntry ? (
                <>
                  <span className="hidden @[180px]:inline">{formatShortDate(lastEntry.entry_date, today)} · </span>
                  {ledgerEntryLabel(lastEntry)} {formatMoney(lastEntry.amount)}
                </>
              ) : (
                "No entries yet"
              )}
            </span>
          </span>
          <DailyBars values={history} />
        </span>
      </span>
    </Link>
  );
}

/**
 * One bar for each day's closing balance, today last and brightest. Each has the color of its
 * own day, since a balance can change sides; a day with nothing owed is only a dot.
 */
function DailyBars({ values }: { values: number[] }) {
  const most = Math.max(...values.map(Math.abs));
  return (
    <span aria-hidden className="draw flex h-11 items-end justify-between md:h-18 @[440px]:flex-1">
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            "w-1 rounded-full",
            v === 0 ? "h-1 bg-line-strong/35" : v > 0 ? "bg-get-mark" : "bg-give-mark",
            v !== 0 && i < values.length - 1 && "opacity-40",
          )}
          style={v === 0 ? undefined : { height: `max(6px, ${Math.round((Math.abs(v) / most) * 1000) / 10}%)` }}
        />
      ))}
    </span>
  );
}
