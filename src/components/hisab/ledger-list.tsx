"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

import { Reveal } from "@/components/motion/reveal";
import type { ContactWithBalance } from "@/lib/data";
import { formatMoney, formatShortDate, ledgerEntryLabel } from "@/lib/format";
import { ContactAvatar } from "./bits";

type Filter = "all" | "get" | "give";

export function LedgerList({ contacts, today }: { contacts: ContactWithBalance[]; today: string }) {
  const params = useSearchParams();
  const initial = params.get("filter");
  const [filter, setFilter] = useState<Filter>(initial === "get" || initial === "give" ? initial : "all");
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
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-3.5 md:flex-row">
        <label className="glass flex h-[46px] flex-1 items-center gap-2.5 rounded-full px-4 text-muted-foreground">
          <Search className="size-[18px]" aria-hidden />
          <span className="sr-only">Search contacts</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or phone"
            className="flex-1 bg-transparent text-[15px] font-medium text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div role="tablist" aria-label="Filter contacts" className="glass grid h-[46px] grid-cols-3 rounded-full p-1 md:w-[360px]">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={filter === t.value}
              onClick={() => setFilter(t.value)}
              className={cn(
                "rounded-full text-[13px] font-semibold transition-colors",
                filter === t.value ? "bg-glass-hi text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <Reveal as="section" className="glass-card rounded-3xl px-3.5 py-0.5" deps={[filter]} stagger={0.04}>
        {visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {contacts.length === 0 ? "No contacts yet. Add the shops and people you deal with." : "No one matches."}
          </p>
        ) : (
          visible.map((c) => {
            const gets = c.balance >= 0;
            const last = c.lastEntry;
            return (
              <Link
                key={c.id}
                href={`/ledger/${c.id}`}
                data-reveal
                className="flex h-16 items-center gap-3 border-b border-border last:border-b-0"
              >
                <ContactAvatar id={c.id} name={c.name} size={42} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-semibold">{c.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {last
                      ? `${formatShortDate(last.entry_date, today)} · ${ledgerEntryLabel(last)} ${formatMoney(last.amount)}`
                      : "No entries yet"}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={cn("tabular text-[15px] font-bold", c.balance === 0 ? "" : gets ? "text-get" : "text-give")}>
                    {formatMoney(c.balance)}
                  </span>
                  {c.balance !== 0 && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        gets ? "bg-get-soft text-get" : "bg-give-soft text-give",
                      )}
                    >
                      {gets ? "Owes you" : "You owe"}
                    </span>
                  )}
                </div>
              </Link>
            );
          })
        )}
      </Reveal>
    </div>
  );
}
