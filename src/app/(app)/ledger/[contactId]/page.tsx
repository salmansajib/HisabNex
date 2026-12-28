import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, BellRing, ChevronLeft, ListOrdered, MoreHorizontal, Phone, Share } from "lucide-react";
import { button, iconButton, rowTile } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { BalanceDial } from "@/components/hisab/balance-dial";
import { RowAmount, RowText } from "@/components/hisab/bits";
import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import { EntryActionBar } from "@/components/quick-add/quick-actions";
import { getContact, getStatement } from "@/lib/data";
import { editFromLedger } from "@/lib/entry-edit";
import { formatMoney, ledgerEntryLabel } from "@/lib/format";

// Static: contacts are per user, so the title can't be prerendered with their name.
export const metadata: Metadata = { title: "Statement" };

/**
 * Contacts belong to each user, so none are known at build time. Cache Components
 * still needs one param to prerender the shell (sidebar, tab bar); this
 * placeholder is it, and it renders as not found.
 */
const PLACEHOLDER = "__placeholder__";
export function generateStaticParams() {
  return [{ contactId: PLACEHOLDER }];
}

export default function ContactPage({ params }: PageProps<"/ledger/[contactId]">) {
  return (
    <Suspense fallback={<div className="glass-card h-56 animate-pulse rounded-xl" />}>
      <ContactStatement params={params} />
    </Suspense>
  );
}

async function ContactStatement({ params }: { params: PageProps<"/ledger/[contactId]">["params"] }) {
  const { contactId } = await params;
  if (contactId === PLACEHOLDER) notFound();
  const [contact, rows] = await Promise.all([getContact(contactId), getStatement(contactId)]);
  if (!contact) notFound();

  const sum = (type: "gave" | "got") => rows.reduce((s, r) => (r.type === type ? s + r.amount : s), 0);
  const [gave, got] = [sum("gave"), sum("got")];
  const first = rows.at(-1);
  const due = rows.find((r) => r.due_date)?.due_date;

  return (
    <div className="flex flex-col gap-4 pb-24 md:pb-0">
      <header className="flex min-h-11 items-center gap-3">
        <Link href="/ledger" aria-label="Back to ledger" className={cn(iconButton, "glass text-foreground")}>
          <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">
          <h1 className="max-w-full truncate text-[17px] leading-6 font-bold">{contact.name}</h1>
          <span className="max-w-full truncate text-xs text-muted-foreground">{contact.phone ?? "No phone number"}</span>
        </div>
        <button type="button" aria-label="More options" className={cn(iconButton, "glass text-foreground")}>
          <MoreHorizontal className="size-5" aria-hidden />
        </button>
      </header>

      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-start">
        <div className="flex flex-col gap-4 md:sticky md:top-8">
          <section aria-label="Balance" className="flex flex-col gap-4">
            <BalanceDial
              balance={contact.balance}
              gave={gave}
              got={got}
              label={contact.balance === 0 ? "All settled" : contact.balance > 0 ? "Owes you" : "You owe"}
            />
            {(first || due) && (
              <p className="text-center text-[13px] text-muted-foreground">
                {[due && `Due ${format(parseISO(due), "d MMM")}`, first && `Since ${format(parseISO(first.entry_date), "d MMM yyyy")}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <dl className="grid grid-cols-3 gap-2">
              {[
                { label: "You gave", value: formatMoney(gave), icon: ArrowUpRight, tone: "text-give" },
                { label: "You got", value: formatMoney(got), icon: ArrowDownLeft, tone: "text-get" },
                { label: "Entries", value: rows.length, icon: ListOrdered, tone: "text-primary" },
              ].map(({ label, value, icon: Icon, tone }) => (
                <div key={label} className="glass-card flex min-w-0 flex-col gap-1 rounded-xl px-3 py-3 max-[359px]:px-2">
                  <dt className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground max-[359px]:gap-1">
                    <Icon className={cn("size-4 shrink-0 max-[359px]:size-3.5", tone)} strokeWidth={2.3} aria-hidden />
                    {label}
                  </dt>
                  <dd className="tabular truncate text-[17px] font-bold tracking-tight">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Remind", icon: BellRing },
                { label: "Share", icon: Share },
                { label: "Call", icon: Phone },
              ].map(({ label, icon: Icon }) => (
                <button key={label} type="button" className={cn(button.quiet, "px-2 max-[359px]:gap-1 max-[359px]:px-1 max-[359px]:text-xs")}>
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
          </section>
          <div className="hidden md:block">
            <EntryActionBar contactId={contact.id} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex min-h-7 items-center justify-between px-1">
            <h2 className="text-[15px] font-bold">Statement</h2>
            <span className="text-xs font-semibold text-muted-foreground">Running balance</span>
          </div>
          <section className="rise-list flex flex-col gap-2">
            {rows.map((r) => {
              const gave = r.type === "gave";
              const tone = r.purchase ? undefined : gave ? "give" : "get";
              const d = parseISO(r.entry_date);
              return (
                <EditEntryButton
                  key={r.id}
                  edit={editFromLedger(r)}
                  label={`Edit: ${ledgerEntryLabel(r)} ${formatMoney(r.amount)}, ${format(d, "d MMM")}`}
                  className={rowTile}
                >
                  <div className="flex w-10 shrink-0 flex-col items-center leading-tight">
                    <span className="text-[17px] font-bold">{format(d, "d")}</span>
                    <span className="text-[11px] font-semibold text-muted-foreground">{format(d, "MMM")}</span>
                  </div>
                  <RowText title={ledgerEntryLabel(r)} detail={[r.purchase?.category?.name, r.note].filter(Boolean).join(" · ")} />
                  <RowAmount
                    tone={tone}
                    note={`Bal ${formatMoney(r.runningBalance, r.runningBalance < 0 ? { sign: "minus" } : {})}`}
                  >
                    {formatMoney(r.amount)}
                  </RowAmount>
                </EditEntryButton>
              );
            })}
          </section>
        </div>
      </div>

      <div className="md:hidden">
        <EntryActionBar contactId={contact.id} />
      </div>
    </div>
  );
}
