import { format, parseISO } from "date-fns";

import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import { EntryActions } from "@/components/quick-add/quick-actions";
import type { StatementRow } from "@/lib/data";
import { editFromLedger } from "@/lib/entry-edit";
import { formatMoney, ledgerEntryLabel, paidBack, splitMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

import { EmptyState, WaitingMark } from "./bits";
import { ShareMeter } from "./share-meter";

/** The balance, how much of it is paid back, and the ways to add to it, across the page. From `md` up. */
export function BalanceBand({
  contactId,
  balance,
  gave,
  got,
  label,
  since,
}: {
  contactId: string;
  balance: number;
  gave: number;
  got: number;
  label: string;
  /** Under the line, e.g. "Since 22 Dec 2026". */
  since: string;
}) {
  const { whole, fraction } = splitMoney(Math.abs(balance));
  const { share, percent } = paidBack(balance, gave, got);
  return (
    <section aria-label="Balance" className="glass-card flex flex-col gap-6 rounded-xl p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className={cn("text-[13px] font-semibold", balance > 0 && "text-get", balance < 0 && "text-give")}>{label}</p>
          <p className="tabular text-[56px] leading-[1.05] font-medium tracking-[-0.045em] whitespace-nowrap">
            <span className="mr-[0.18em] inline-block -translate-y-[0.62em] text-[0.46em] leading-none text-muted-foreground">৳</span>
            {whole.replace("৳", "")}
            {fraction !== ".00" && <span className="text-[0.46em] tracking-normal text-muted-foreground">{fraction}</span>}
          </p>
        </div>
        <EntryActions contactId={contactId} balance={balance} />
      </div>
      {gave + got > 0 && (
        <div className="flex flex-col gap-2.5">
          <ShareMeter share={share} />
          <div className="flex justify-between gap-4 text-[13px] text-muted-foreground">
            <span>
              <b className="tabular font-semibold text-foreground">{percent}</b> paid back
            </span>
            <span>{since}</span>
          </div>
        </div>
      )}
    </section>
  );
}

/** Rows share the list's columns, so the amounts line up whatever their length. */
const ROW = "col-span-full grid grid-cols-subgrid items-center px-3";
const AMOUNT = "tabular text-right text-sm font-semibold";

/** The statement as a passbook: a column each for what you gave, what you got and the balance after it. From `md` up. */
export function Passbook({ rows, gave, got, today }: { rows: StatementRow[]; gave: number; got: number; today: string }) {
  return (
    <section aria-label="Statement" className="glass-card rounded-xl p-2">
      {rows.length === 0 ? (
        <EmptyState>No entries yet. Add the first one with the buttons above.</EmptyState>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_repeat(3,minmax(5.25rem,auto))] gap-x-5 lg:gap-x-8">
          {/* Hidden from screen readers: each row says all of this itself. */}
          <div aria-hidden className={cn(ROW, "h-10 text-xs font-medium text-muted-foreground")}>
            <span>Date</span>
            <span>Entry</span>
            <span className="text-right">You gave</span>
            <span className="text-right">You got</span>
            <span className="text-right">Balance</span>
          </div>
          <ul className="col-span-full grid grid-cols-subgrid">
            {rows.map((r) => {
              const date = parseISO(r.entry_date);
              // The year only when it isn't this one.
              const day = format(date, r.entry_date.slice(0, 4) === today.slice(0, 4) ? "d MMM" : "d MMM yyyy");
              const detail = [r.purchase?.category?.name, r.note].filter(Boolean).join(" · ");
              const after = formatMoney(r.runningBalance, r.runningBalance < 0 ? { sign: "minus" } : {});
              return (
                <li key={r.id} className="col-span-full grid grid-cols-subgrid border-t border-border/60">
                  <EditEntryButton
                    edit={editFromLedger(r)}
                    label={`Edit: ${ledgerEntryLabel(r)} ${formatMoney(r.amount)}, ${day}${detail && `, ${detail}`}. Balance after: ${after}`}
                    className={cn(
                      ROW,
                      "my-1 min-h-14 rounded-lg text-left transition active:scale-[0.995] hover:bg-sunken focus-visible:outline-2 focus-visible:outline-primary",
                    )}
                  >
                    <span className="tabular text-[13px] whitespace-nowrap text-muted-foreground">{day}</span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">{ledgerEntryLabel(r)}</span>
                      {(detail || r.waiting) && (
                        <span className="truncate text-xs text-muted-foreground">
                          {r.waiting && <WaitingMark alone={!detail} />}
                          {detail}
                        </span>
                      )}
                    </span>
                    <span className={AMOUNT}>{r.type === "gave" && formatMoney(r.amount)}</span>
                    <span className={AMOUNT}>{r.type === "got" && formatMoney(r.amount)}</span>
                    <span className={cn(AMOUNT, "font-bold")}>{after}</span>
                  </EditEntryButton>
                </li>
              );
            })}
          </ul>
          {rows.length > 1 && (
            <div className={cn(ROW, "h-12 border-t border-line-strong/60")}>
              <span className="col-span-2 text-[13px] text-muted-foreground">Total of {rows.length} entries</span>
              <span className={AMOUNT}>
                <span className="sr-only">You gave </span>
                {formatMoney(gave)}
              </span>
              <span className={AMOUNT}>
                <span className="sr-only">You got </span>
                {formatMoney(got)}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
