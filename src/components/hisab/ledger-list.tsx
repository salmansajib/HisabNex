"use client";

import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { field, fieldInput } from "@/lib/ui";
import { cn } from "@/lib/utils";

import type { ContactWithBalance } from "@/lib/data";
import { Card, EmptyState } from "./bits";
import { ContactCard } from "./contact-card";
import { Segmented } from "./segmented";

type Filter = "all" | "get" | "give";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "get", label: "Owe you" },
  { value: "give", label: "You owe" },
];

export function LedgerList({
  contacts,
  totals,
  today,
}: {
  contacts: ContactWithBalance[];
  /** Everything owed to you and everything you owe. */
  totals: { receivable: number; payable: number };
  today: string;
}) {
  const params = useSearchParams();
  // The URL holds the filter, so the balance tiles can link to it.
  const param = params.get("filter");
  const filter: Filter = param === "get" || param === "give" ? param : "all";
  const setFilter = (f: Filter) => window.history.replaceState(null, "", f === "all" ? "/ledger" : `/ledger?filter=${f}`);
  const [query, setQuery] = useState("");

  const onSide = useMemo(
    () =>
      contacts
        .filter((c) => filter === "all" || (filter === "get" ? c.balance > 0 : c.balance < 0))
        // Biggest balance first, settled last. Equal ones keep their order: most recent activity first.
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)),
    [contacts, filter],
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return onSide;
    const digits = q.replace(/\D/g, "");
    return onSide.filter((c) => {
      const phone = (c.phone ?? "").replace(/\D/g, "");
      return c.name.toLowerCase().includes(q) || (digits.length > 0 && phone.includes(digits));
    });
  }, [onSide, query]);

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
        <Segmented label="Filter contacts" options={FILTERS} value={filter} onChange={setFilter} className="md:w-[360px]" />
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState>
            {contacts.length === 0 ? "No contacts yet. Add the shops and people you deal with." : "No one matches."}
          </EmptyState>
        </Card>
      ) : (
        <div className="@container">
          {/* A new filter brings the cards in again. Searching doesn't: they come and go with every letter. */}
          <section
            key={filter}
            className={cn(
              "grid gap-2 @[290px]:grid-cols-2 md:gap-4",
              // Never more columns than people, so a short list still fills the row. Searching keeps the size.
              onSide.length === 1 && "@[290px]:grid-cols-1",
              onSide.length > 2 && "@[640px]:grid-cols-3",
              onSide.length > 6 && "@[1040px]:grid-cols-4",
              !query && "rise-list",
            )}
          >
            {visible.map((c) => (
              <ContactCard key={c.id} contact={c} total={c.balance > 0 ? totals.receivable : totals.payable} today={today} />
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
