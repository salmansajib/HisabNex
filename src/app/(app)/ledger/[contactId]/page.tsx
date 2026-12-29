import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ListOrdered } from "lucide-react";
import { iconButton, pageHeader, rowTile } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { BalanceDial } from "@/components/hisab/balance-dial";
import { ContactAvatar, RowAmount, RowText } from "@/components/hisab/bits";
import { ContactMenu, ContactQuickActions } from "@/components/hisab/contact-actions";
import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { BalanceBand, Passbook } from "@/components/hisab/passbook";
import { AccountSlot } from "@/components/shell/account-slot";
import { EditEntryButton } from "@/components/quick-add/edit-entry-button";
import { EntryActionBar } from "@/components/quick-add/quick-actions";
import { statementText } from "@/lib/contact-message";
import { getContact, getStatement, getToday } from "@/lib/data";
import { editFromLedger } from "@/lib/entry-edit";
import { formatMoney, ledgerEntryLabel } from "@/lib/format";

// Static: contacts are per user, so the title can't be prerendered with their name.
export const metadata: Metadata = { title: "Statement" };

/**
 * Contacts belong to each user, so none are known at build time. Cache Components
 * still needs one param to prerender the shell (the dock); this
 * placeholder is it, and it renders as not found.
 */
const PLACEHOLDER = "__placeholder__";
export function generateStaticParams() {
  return [{ contactId: PLACEHOLDER }];
}

export default function ContactPage({ params }: PageProps<"/ledger/[contactId]">) {
  return (
    <Suspense fallback={<PageSkeleton contact />}>
      <ContactStatement params={params} />
    </Suspense>
  );
}

async function ContactStatement({ params }: { params: PageProps<"/ledger/[contactId]">["params"] }) {
  const { contactId } = await params;
  if (contactId === PLACEHOLDER) notFound();
  const [contact, rows, today] = await Promise.all([getContact(contactId), getStatement(contactId), getToday()]);
  if (!contact) notFound();

  const sum = (type: "gave" | "got") => rows.reduce((s, r) => (r.type === type ? s + r.amount : s), 0);
  const [gave, got] = [sum("gave"), sum("got")];
  const first = rows.at(-1);
  const due = rows.find((r) => r.due_date)?.due_date;

  // Only what the buttons need goes to the browser.
  const { id, name, phone, note, entryCount, purchaseCount } = contact;
  // To the paisa, so a rounding error in the sum can't show up as a balance.
  const managed = { id, name, phone, note, entryCount, purchaseCount, balance: Math.round(contact.balance * 100) / 100 };
  const statement = statementText({
    balance: managed.balance,
    entries: rows.slice(0, 5).map((r) => ({
      date: r.entry_date,
      type: r.type,
      amount: r.amount,
      credit: r.purchase !== null,
      balanceBefore: r.balanceBefore,
    })),
    total: rows.length,
    today,
  });

  const label = contact.balance === 0 ? "All settled" : contact.balance > 0 ? "Owes you" : "You owe";
  const since = [due && `Due ${format(parseISO(due), "d MMM")}`, first && `Since ${format(parseISO(first.entry_date), "d MMM yyyy")}`]
    .filter(Boolean)
    .join(" · ");

  return (
    // Not the full width of a large screen, so a row's date and balance stay easy to connect.
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <header className={pageHeader}>
        <Link href="/ledger" aria-label="Back to ledger" className={cn(iconButton, "glass text-foreground")}>
          <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
        </Link>
        <span className="hidden md:block">
          <ContactAvatar id={id} name={name} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center md:items-start md:text-left">
          <h1 className="max-w-full truncate text-[17px] leading-6 font-bold md:text-xl">{name}</h1>
          <span className="max-w-full truncate text-xs text-muted-foreground">{phone ?? "No phone number"}</span>
        </div>
        <div className="flex gap-2">
          <ContactQuickActions compact contact={managed} statement={statement} className="hidden md:flex" />
          <ContactMenu contact={managed} />
          <AccountSlot />
        </div>
      </header>

      {/* From `md` up: the balance across the page, and the statement as a table. */}
      <div className="rise-list hidden flex-col gap-4 md:flex">
        <BalanceBand contactId={id} balance={managed.balance} gave={gave} got={got} label={label} since={since} />
        <Passbook rows={rows} gave={gave} got={got} today={today} />
      </div>

      {/* Phones: the dial, and the statement as tiles. */}
      <div className="flex flex-col gap-4 md:hidden">
        <section aria-label="Balance" className="flex flex-col gap-4">
          <BalanceDial balance={contact.balance} gave={gave} got={got} label={label} />
          {since && <p className="text-center text-[13px] text-muted-foreground">{since}</p>}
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
          <ContactQuickActions contact={managed} statement={statement} />
        </section>

        <div className="flex flex-col gap-2">
          <div className="flex min-h-7 items-center justify-between px-1">
            <h2 className="text-[15px] font-bold">Statement</h2>
            <span className="text-xs font-semibold text-muted-foreground">Running balance</span>
          </div>
          <section className="rise-list flex flex-col gap-2">
            {rows.map((r) => {
              const tone = r.purchase ? undefined : r.type === "gave" ? "give" : "get";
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

        <EntryActionBar contactId={id} />
      </div>
    </div>
  );
}
