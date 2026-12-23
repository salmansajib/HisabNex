"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { field, fieldInput, rowTile } from "@/lib/ui";
import { cn } from "@/lib/utils";

import { Reveal } from "@/components/motion/reveal";
import type { ContactWithBalance } from "@/lib/data";
import { formatMoney, formatShortDate, ledgerEntryLabel } from "@/lib/format";
import { Card, ContactAvatar, EmptyState, RowAmount, RowText } from "./bits";
import { Segmented } from "./segmented";

type Filter = "all" | "get" | "give";

export function LedgerList({ contacts, today }: { contacts: ContactWithBalance[]; today: string }) {
  const params = useSearchParams();
  // The URL holds the filter, so the balance tiles can link to it.
  const param = params.get("filter");
  const filter: Filter = param === "get" || param === "give" ? param : "all";
  const setFilter = (f: Filter) => window.history.replaceState(null, "", f === "all" ? "/ledger" : `/ledger?filter=${f}`);
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filter === "get" && c.balance <= 0) return false;
      if (filter === "give" && c.balance >= 0) return false;
      if (!q) return true;
      const digits = q.replace(/\D/g, "");
      const phone = (c.phone ?? "").replace(/\D/g, "");
      return c.name.toLowerCase().includes(q) || (digits.length > 0 && phone.includes(digits));
    });
  }, [contacts, filter, query]);

  const tabs: { value: Filter; label: string }[] = [
    { value: "all", label: `All · ${contacts.length}` },
    { value: "get", label: "Owe you" },
    { value: "give", label: "You owe" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 md:flex-row">
        <label className={cn(field, "md:flex-1")}>
          <Search className="size-[18px]" aria-hidden />
          <span className="sr-only">Search contacts</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or phone"
            className={fieldInput}
          />
        </label>
        <Segmented label="Filter contacts" options={tabs} value={filter} onChange={setFilter} className="md:w-[360px]" />
      </div>

      <Reveal as="section" className="flex flex-col gap-2" deps={[filter]} stagger={0.04}>
        {visible.length === 0 ? (
          <Card>
            <EmptyState>
              {contacts.length === 0 ? "No contacts yet. Add the shops and people you deal with." : "No one matches."}
            </EmptyState>
          </Card>
        ) : (
          visible.map((c) => {
            const last = c.lastEntry;
            const tone = c.balance === 0 ? undefined : c.balance > 0 ? "get" : "give";
            return (
              <Link key={c.id} href={`/ledger/${c.id}`} data-reveal className={rowTile}>
                <ContactAvatar id={c.id} name={c.name} />
                <RowText
                  title={c.name}
                  detail={
                    last
                      ? `${formatShortDate(last.entry_date, today)} · ${ledgerEntryLabel(last)} ${formatMoney(last.amount)}`
                      : "No entries yet"
                  }
                />
                <RowAmount tone={tone} note={tone ? (tone === "get" ? "Owes you" : "You owe") : "All settled"}>
                  {formatMoney(c.balance)}
                </RowAmount>
              </Link>
            );
          })
        )}
      </Reveal>
    </div>
  );
}
