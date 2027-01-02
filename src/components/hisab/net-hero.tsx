"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { formatBrief, formatMoney, splitMoney } from "@/lib/format";
import { netStems, type NetPerson, type NetStem } from "@/lib/net-stems";
import { button, iconButton } from "@/lib/ui";
import { cn } from "@/lib/utils";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-primary";

/**
 * Home's main card: your net position, over a line for each person behind it, up when they owe
 * you and down when you owe them. Choosing a line puts that person in place of the total, with
 * the button that settles the balance. Choosing it again, Escape or an empty spot lets go.
 */
export function NetHero({ receivable, payable, people }: { receivable: number; payable: number; people: NetPerson[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const lastPressed = useRef<HTMLButtonElement>(null);
  const stems = netStems(people);
  const lit = stems.find((s) => s.id === selected);

  return (
    <section
      aria-label="Net position"
      className="net-card @container [--rise-from:1] flex min-w-0 flex-col justify-between gap-4 rounded-xl p-4"
      onClick={(e) => {
        if (!(e.target as Element).closest("a, button")) setSelected(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setSelected(null);
      }}
    >
      {/* The total stays in place while someone is shown over it, so the card never changes height. */}
      <div className="grid *:col-start-1 *:row-start-1 *:min-w-0">
        <div className={cn("flex flex-col gap-2", lit && "invisible")}>
          <h2 className="h-7 text-[15px] leading-7 font-bold">Net position</h2>
          <Amount value={receivable - payable} />
          <div className="mt-1 flex justify-between gap-3">
            <Side kind="get" amount={receivable} />
            <Side kind="give" amount={payable} />
          </div>
        </div>
        {lit && (
          <Chosen
            key={lit.id}
            stem={lit}
            onClose={() => {
              setSelected(null);
              // The close button is gone, so the keyboard goes back to the line it came from.
              lastPressed.current?.focus();
            }}
          />
        )}
      </div>
      {stems.length > 0 ? (
        <Stems
          stems={stems}
          selected={lit?.id ?? null}
          onSelect={(id, el) => {
            lastPressed.current = el;
            setSelected(id === selected ? null : id);
          }}
        />
      ) : (
        <p className="text-[13px] text-muted-foreground">You are even with everyone.</p>
      )}
    </section>
  );
}

/** One person, or everyone in a group, in place of the total. */
function Chosen({ stem, onClose }: { stem: NetStem; onClose: () => void }) {
  const { open } = useQuickAdd();
  const get = stem.balance > 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-7 items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-[15px] leading-7 font-bold">{stem.name}</h2>
        <button type="button" aria-label="Back to net position" onClick={onClose} className={cn(iconButton, "-mr-3")}>
          <X className="size-[18px]" aria-hidden />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Amount value={Math.abs(stem.balance)} beside={!stem.group} />
        {!stem.group && (
          <button
            type="button"
            onClick={() => open({ kind: get ? "got" : "gave", contactId: stem.id })}
            className={cn(button.primary, "px-4 text-[13px]")}
          >
            {get ? "Got money" : "Gave money"}
          </button>
        )}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3 text-[13px] leading-6">
        <span className="min-w-0 truncate text-muted-foreground">
          {stem.group ? (get ? "They owe you" : "You owe them") : get ? "Owes you" : "You owe"}
        </span>
        <Link
          href={stem.group ? `/ledger?filter=${get ? "get" : "give"}` : `/ledger/${stem.id}`}
          className={cn("-m-2 shrink-0 rounded-lg p-2 font-semibold transition hover:bg-foreground/5 active:scale-[0.985]", FOCUS)}
        >
          {stem.group ? "See them in Ledger" : "See all entries"}
        </Link>
      </div>
    </div>
  );
}

/**
 * A large, light number. Sized by the card's width, and smaller for long amounts, so any amount
 * fits on one line. `beside` leaves room for a button. The line's height stays.
 */
function Amount({ value, beside = false }: { value: number; beside?: boolean }) {
  const { whole, fraction } = splitMoney(value);
  // Read from the rounded amount, so a rounding error in the sum can't tip it.
  const even = !/[1-9]/.test(whole + fraction);
  const digits = even ? "0" : whole.replace(/[−৳]/g, "");
  const cents = !even && fraction !== ".00";
  // About 0.58em a character; the decimals are half as large.
  const ems = Math.round((whole.length + (cents ? 1.5 : 0)) * 58) / 100;
  return (
    <p
      className="tabular flex h-[calc(min(17cqi,68px)*1.05)] min-w-0 items-center leading-none font-medium tracking-[-0.045em] whitespace-nowrap"
      style={{ fontSize: `clamp(18px, calc((100cqi - ${beside ? 128 : 0}px) / ${ems}), min(17cqi, 68px))` }}
    >
      <span>
        {!even && value < 0 && "−"}
        <span className="mr-[0.18em] inline-block -translate-y-[0.62em] text-[0.46em] leading-none text-muted-foreground">৳</span>
        {digits}
        {cents && <span className="text-[0.46em] tracking-normal text-muted-foreground">{fraction}</span>}
      </span>
    </p>
  );
}

function Side({ kind, amount }: { kind: "get" | "give"; amount: number }) {
  const get = kind === "get";
  return (
    <Link
      href={`/ledger?filter=${kind}`}
      className={cn(
        // One line each when both fit; a long amount goes under its label.
        "-m-2 flex min-w-0 flex-wrap items-baseline gap-x-2 rounded-lg p-2 transition active:scale-[0.985] hover:bg-foreground/5",
        FOCUS,
        !get && "justify-end text-right",
      )}
    >
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {/* Half a coin, as in the logo: the color of this side's lines. */}
        <span aria-hidden className={cn("h-2.5 w-[5px]", get ? "rounded-l-full bg-get-mark" : "rounded-r-full bg-give-mark")} />
        {get ? "Owed to you" : "You owe"}
      </span>
      <span className="tabular text-[15px] leading-6 font-semibold tracking-tight">{formatMoney(amount)}</span>
    </Link>
  );
}

/** Above and below the lines, for the amounts at their ends. */
const LABEL_ROOM = 20;
const PLOT = "h-36 md:h-40";
/** Rounded, so the server and every browser write the same number. */
const round4 = (n: number) => Math.round(n * 10000) / 10000;

/** All lines are on one scale, from a shared ground line. A group's line is neutral. */
function Stems({
  stems,
  selected,
  onSelect,
}: {
  stems: NetStem[];
  selected: string | null;
  onSelect: (id: string, el: HTMLButtonElement) => void;
}) {
  const up = Math.max(0, ...stems.map((s) => s.balance));
  const down = Math.max(0, ...stems.map((s) => -s.balance));
  const rooms = (up > 0 ? LABEL_ROOM : 0) + (down > 0 ? LABEL_ROOM : 0);
  const ground = `calc((100% - ${rooms}px) * ${round4(up / (up + down))} + ${up > 0 ? LABEL_ROOM : 0}px)`;

  return (
    <ul className="-mx-1 -mb-1.5 flex justify-center">
      {stems.map((s) => {
        const get = s.balance > 0;
        const chosen = s.id === selected;
        return (
          <li key={s.id} className="relative flex max-w-24 min-w-0 flex-1">
            {/* Outside the button, so the ground stays even while the other lines are dimmed. */}
            <span aria-hidden className={cn(PLOT, "pointer-events-none absolute inset-x-0 top-0")}>
              <span className="absolute inset-x-0 h-px bg-line-strong/50" style={{ top: ground }} />
            </span>
            <button
              type="button"
              aria-pressed={chosen}
              aria-label={`${s.name}, ${s.group ? (get ? "owe you" : "you owe them") : get ? "owes you" : "you owe"} ${formatMoney(s.balance)}`}
              onClick={(e) => onSelect(s.id, e.currentTarget)}
              className={cn(
                "group flex min-w-0 flex-1 flex-col gap-1.5 rounded-lg pb-1.5 transition active:scale-[0.97]",
                FOCUS,
                selected && !chosen && "opacity-50 hover:opacity-100",
              )}
            >
              <span aria-hidden className={cn(PLOT, "relative block w-full")}>
                {/* The space on this person's side of the ground. */}
                <span className="absolute inset-x-0" style={get ? { top: 0, height: ground } : { top: ground, bottom: 0 }}>
                  <Line stem={s} chosen={chosen} share={Math.abs(s.balance) / (get ? up : down)} />
                </span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "w-full text-center text-[11px] leading-4 transition-colors group-hover:text-foreground",
                  chosen ? "font-semibold text-foreground" : "text-muted-foreground",
                  // "11 more" may reach a little into the space beside it; names are cut.
                  s.group ? "flex justify-center whitespace-nowrap" : "truncate tracking-tight",
                )}
              >
                {s.label}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A hairline from the ground to a dot, with its amount at the end. Even the smallest is long enough to see. */
function Line({ stem, chosen, share }: { stem: NetStem; chosen: boolean; share: number }) {
  const get = stem.balance > 0;
  return (
    <span
      className={cn("absolute left-1/2 w-0.5 -translate-x-1/2", get ? "bottom-0" : "top-0", stem.group ? "text-line-strong" : get ? "text-get-mark" : "text-give-mark")}
      style={{ height: `max(8px, calc((100% - ${LABEL_ROOM}px) * ${round4(share)}))` }}
    >
      {/* Below the ground it is the same line, upside down. */}
      <span className={cn("absolute inset-0", !get && "-scale-y-100")}>
        <span className="draw-up absolute inset-0">
          <span className="absolute inset-0 bg-current" />
          <span
            className={cn(
              "absolute -top-2 left-1/2 size-4 -translate-x-1/2 scale-40 rounded-full bg-current opacity-0 transition duration-250 ease-glide group-hover:scale-100 group-hover:opacity-25",
              chosen && "scale-100 opacity-30 group-hover:opacity-30",
            )}
          />
          <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-foreground" />
        </span>
      </span>
      <span
        className={cn(
          "tabular absolute left-1/2 -translate-x-1/2 text-[11px] leading-none font-semibold text-foreground",
          get ? "bottom-full mb-[9px]" : "top-full mt-[9px]",
        )}
      >
        {formatBrief(Math.abs(stem.balance))}
      </span>
    </span>
  );
}
