"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type FocusEvent, type PointerEvent } from "react";

import { formatBrief, formatMoney, formatShare, splitMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CategoryIcon } from "./bits";

export type CategoryStem = { id: string; name: string; value: number; icon?: string | null };

/** What fits side by side on the narrowest phone. With more, the last stem stands for all the small ones. */
const MOST = 7;
const MORE = "more";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-primary";

/**
 * Spending by category, biggest first: a hairline and dot for each, like `ShareMeter` standing
 * up. Pointing at one lights it and puts its name, amount and share in place of the total;
 * choosing it is a filter, and choosing it again lets go.
 */
export function CategoryStems({
  items,
  total,
  selected,
  onSelect,
}: {
  /** Biggest first. */
  items: CategoryStem[];
  total: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [pointed, setPointed] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const listId = useId();

  const folds = items.length > MOST;
  const rest = folds ? items.slice(MOST - 1) : [];
  const more = { id: MORE, name: "More", value: rest.reduce((n, c) => n + c.value, 0) };
  const stems: CategoryStem[] = folds ? [...items.slice(0, MOST - 1), more] : items;
  const tallest = Math.max(...stems.map((c) => c.value));

  const find = (id: string | null) => (id === MORE && folds ? more : items.find((c) => c.id === id));
  const lit = find(pointed) ?? find(selected);
  // A small category lights the stem it is part of.
  const litStem = lit && (rest.includes(lit) ? more : lit);

  const point = (id: string) => ({
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && setPointed(id),
    onPointerLeave: () => setPointed(null),
    onFocus: (e: FocusEvent) => e.currentTarget.matches(":focus-visible") && setPointed(id),
    onBlur: () => setPointed(null),
  });
  const choose = (id: string) => ({ "aria-pressed": id === selected, onClick: () => onSelect(id === selected ? null : id) });

  const { whole, fraction } = splitMoney(lit ? lit.value : total);

  return (
    <section
      aria-label="Spending by category"
      className="glass-card flex min-w-0 flex-col gap-4 rounded-xl p-4"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        setPointed(null);
        onSelect(null);
      }}
    >
      <div className="min-w-0">
        <h2 className="min-h-7 truncate text-[15px] leading-7 font-bold">{lit ? lit.name : "Spent"}</h2>
        <p className={cn("tabular mt-1 leading-[1.05] font-medium tracking-[-0.045em] whitespace-nowrap", whole.length > 11 ? "text-[30px]" : "text-[40px]")}>
          <span className="mr-[0.18em] inline-block -translate-y-[0.62em] text-[0.46em] leading-none text-muted-foreground">৳</span>
          {whole.replace("৳", "")}
          {fraction !== ".00" && <span className="text-[0.46em] tracking-normal text-muted-foreground">{fraction}</span>}
        </p>
        <p className="mt-2 truncate text-[13px] text-muted-foreground">
          {lit
            ? `${formatShare(lit.value / total)} of the month${lit === more ? `, ${rest.length} categories` : ""}`
            : items.length > 0
              ? `Most on ${items[0].name}, ${formatShare(items[0].value / total)}`
              : "Nothing spent."}
        </p>
      </div>

      {stems.length > 0 && (
        <ul className="-mx-1.5 flex">
          {stems.map((c, i) => {
            const strong = litStem ? c.id === litStem.id : i === 0;
            return (
              <li key={c.id} className="flex max-w-20 min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={`${c.name}, ${formatMoney(c.value)}, ${formatShare(c.value / total)}`}
                  {...point(c.id)}
                  {...(c.id === MORE ? { "aria-expanded": open, "aria-controls": listId, onClick: () => setOpen(!open) } : choose(c.id))}
                  className={cn("flex min-w-0 flex-1 flex-col rounded-lg pt-1 pb-2 transition", FOCUS, litStem && !strong && "opacity-50")}
                >
                  <span className="flex h-32 w-full items-end justify-center border-b border-line-strong/40">
                    {/* The tallest leaves room for its amount. Even the smallest is long enough to see. */}
                    <span className="relative w-0.5" style={{ height: `max(6px, ${Math.round((c.value / tallest) * 8400) / 100}%)` }}>
                      <span
                        className={cn(
                          "tabular absolute bottom-full left-1/2 mb-2 -translate-x-1/2 text-[11px] leading-none font-semibold transition-colors",
                          !strong && "text-muted-foreground",
                        )}
                      >
                        {formatBrief(c.value)}
                      </span>
                      <span className="draw-up absolute inset-0">
                        <span className={cn("absolute inset-0 rounded-full transition-colors", strong ? "bg-(--lit)" : "bg-line-strong")} />
                        <span
                          className={cn(
                            "absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-foreground transition-shadow",
                            litStem && strong && "ring-4 ring-(--lit)/30",
                          )}
                        />
                      </span>
                    </span>
                  </span>
                  <span className={cn("flex h-8 w-full items-end justify-center transition-colors", !(litStem && strong) && "text-muted-foreground")}>
                    {c.id === MORE ? (
                      <ChevronDown aria-hidden className={cn("size-[18px] transition-transform", open && "rotate-180")} strokeWidth={2} />
                    ) : (
                      <CategoryIcon name={c.name} icon={c.icon} />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {folds && (
        <ul id={listId} hidden={!open} className="-mx-1.5 -mt-2 flex flex-col">
          {rest.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                {...point(c.id)}
                {...choose(c.id)}
                className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg px-1.5 text-[13px] transition", FOCUS, c === lit ? "bg-muted" : "hover:bg-sunken")}
              >
                <span className="text-muted-foreground">
                  <CategoryIcon name={c.name} icon={c.icon} />
                </span>
                <span className="min-w-0 flex-1 truncate text-left font-medium">{c.name}</span>
                <span className="tabular shrink-0 font-bold">{formatMoney(c.value)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
