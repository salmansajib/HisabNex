import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import { BellRing, ChevronLeft, MoreHorizontal, Phone, Share } from "lucide-react";
import { button, iconButton, rowTile } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { ContactAvatar, RowAmount, RowText } from "@/components/hisab/bits";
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
    <Suspense fallback={<div className="glass h-56 animate-pulse rounded-xl" />}>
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
    <div className="flex flex-col gap-4 pb-24 md:pb-0">
      <header className="glass flex h-16 items-center gap-2 rounded-xl px-2">
        <Link href="/ledger" aria-label="Back to ledger" className={iconButton}>
          <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
        </Link>
        <ContactAvatar id={contact.id} name={contact.name} />
        <div className="ml-1 flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="truncate text-[15px] font-bold">{contact.name}</h1>
          <span className="truncate text-xs text-muted-foreground">{contact.phone ?? "No phone number"}</span>
        </div>
        <button type="button" aria-label="More options" className={iconButton}>
          <MoreHorizontal className="size-5" aria-hidden />
        </button>
      </header>

      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-start">
        <div className="flex flex-col gap-4 md:sticky md:top-8">
          <section className="glass flex flex-col gap-3 rounded-xl p-4">
            <div className="flex flex-col gap-1">
              <span className={cn("text-[13px] font-semibold", contact.balance === 0 ? "text-muted-foreground" : gets ? "text-get" : "text-give")}>
                {contact.balance === 0 ? "All settled" : gets ? `${contact.name} owes you` : `You owe ${contact.name}`}
              </span>
              <CountUp value={Math.abs(contact.balance)} className="tabular text-[40px] leading-[44px] font-extrabold tracking-tight" />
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
          <Reveal as="section" className="flex flex-col gap-2" stagger={0.05}>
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
          </Reveal>
        </div>
      </div>

      <div className="md:hidden">
        <EntryActionBar contactId={contact.id} />
      </div>
    </div>
  );
}
