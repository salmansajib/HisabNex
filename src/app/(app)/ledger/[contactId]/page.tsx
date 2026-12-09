import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import { BellRing, ChevronLeft, MoreHorizontal, Phone, Share } from "lucide-react";
import { cn } from "@/lib/utils";

import { ContactAvatar } from "@/components/hisab/bits";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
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
    <Suspense fallback={<div className="glass h-56 animate-pulse rounded-[28px]" />}>
      <ContactStatement params={params} />
    </Suspense>
  );
}

async function ContactStatement({ params }: { params: PageProps<"/ledger/[contactId]">["params"] }) {
  const { contactId } = await params;
  if (contactId === PLACEHOLDER) notFound();
  const [contact, rows] = await Promise.all([getContact(contactId), getStatement(contactId)]);
  if (!contact) notFound();

  const gets = contact.balance >= 0;
  const first = rows.at(-1);
  const due = rows.find((r) => r.due_date)?.due_date;

  return (
    <div className="flex flex-col gap-3.5 pb-24 md:pb-0">
      <header className="glass flex h-[52px] items-center gap-3 rounded-full px-1.5">
        <Link href="/ledger" aria-label="Back to ledger" className="flex size-10 items-center justify-center rounded-full hover:bg-muted">
          <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
        </Link>
        <ContactAvatar id={contact.id} name={contact.name} size={36} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-[15px] font-bold">{contact.name}</h1>
          <span className="truncate text-xs text-muted-foreground">{contact.phone ?? "No phone number"}</span>
        </div>
        <button type="button" aria-label="More options" className="flex size-10 items-center justify-center rounded-full hover:bg-muted">
          <MoreHorizontal className="size-5" aria-hidden />
        </button>
      </header>

      <div className="grid gap-3.5 md:grid-cols-[1fr_1.2fr] md:items-start md:gap-5">
        <div className="flex flex-col gap-3.5 md:sticky md:top-8">
          <section className="glass flex flex-col gap-3.5 rounded-[28px] p-5">
            <div className="flex flex-col gap-1">
              <span className={cn("text-[13px] font-semibold", contact.balance === 0 ? "text-muted-foreground" : gets ? "text-get" : "text-give")}>
                {contact.balance === 0 ? "All settled" : gets ? `${contact.name} owes you` : `You owe ${contact.name}`}
              </span>
              <CountUp value={Math.abs(contact.balance)} className="tabular text-[40px] leading-[44px] font-bold tracking-tight" />
              <span className="text-[13px] text-muted-foreground">
                {due ? `Due ${format(parseISO(due), "d MMM")} · ` : ""}
                {rows.length} {rows.length === 1 ? "entry" : "entries"}
                {first ? ` since ${format(parseISO(first.entry_date), "d MMM")}` : ""}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Remind", icon: BellRing },
                { label: "Share", icon: Share },
                { label: "Call", icon: Phone },
              ].map(({ label, icon: Icon }) => (
                <button key={label} type="button" className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-muted text-[13px] font-semibold hover:bg-accent">
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
          </section>
          <div className="hidden md:block">
            <EntryActionBar contactId={contact.id} />
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-base font-bold">Statement</h2>
            <span className="text-xs font-semibold text-muted-foreground">Running balance</span>
          </div>
          <Reveal as="section" className="glass-card rounded-3xl px-3.5 py-0.5" stagger={0.05}>
            {rows.map((r) => {
              const gave = r.type === "gave";
              const tone = r.purchase ? "" : gave ? "text-give" : "text-get";
              const d = parseISO(r.entry_date);
              return (
                <EditEntryButton
                  key={r.id}
                  edit={editFromLedger(r)}
                  label={`Edit: ${ledgerEntryLabel(r)} ${formatMoney(r.amount)}, ${format(d, "d MMM")}`}
                  className="flex h-[66px] items-center gap-3 border-b border-border last:border-b-0"
                >
                  <div className="flex w-11 shrink-0 flex-col items-center leading-tight">
                    <span className="text-[17px] font-bold">{format(d, "d")}</span>
                    <span className="text-[11px] font-semibold text-muted-foreground">{format(d, "MMM")}</span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={cn("text-sm font-semibold", tone)}>{ledgerEntryLabel(r)}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {r.purchase?.category ? `${r.purchase.category.name} · ` : ""}
                      {r.note ?? "—"}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    <span className={cn("tabular text-[15px] font-bold", tone)}>{formatMoney(r.amount)}</span>
                    <span className="tabular text-[11px] text-muted-foreground">Bal {formatMoney(r.runningBalance, r.runningBalance < 0 ? { sign: "minus" } : {})}</span>
                  </div>
                </EditEntryButton>
              );
            })}
          </Reveal>
        </div>
      </div>

      <div className="md:hidden">
        <EntryActionBar contactId={contact.id} />
      </div>
    </div>
  );
}
