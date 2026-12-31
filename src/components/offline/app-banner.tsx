"use client";

import { CircleAlert, RefreshCw, WifiOff } from "lucide-react";
import { useOffline } from "next/offline";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ContactSheet } from "@/components/hisab/add-contact";
import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { BannerPill } from "@/components/pwa/offline-banner";
import { useQuickAdd } from "@/components/quick-add/quick-add-context";
import { editFromOutbox } from "@/lib/entry-edit";
import { formatAgo, formatDayLabel, formatMoney } from "@/lib/format";
import { todayInDhaka } from "@/lib/data/derive";
import type { OutboxEntry } from "@/lib/offline/db";
import { useOfflineState } from "@/lib/offline/store";
import { discardEntry, usesOutbox } from "@/lib/offline/sync";
import { button } from "@/lib/ui";
import { useIsOfflineApp } from "./connection";

const entries = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;
const KIND: Record<OutboxEntry["input"]["kind"], string> = {
  expense: "Expense",
  credit: "Bought on credit",
  gave: "Gave money",
  got: "Got money",
};

/** The time, renewed every half minute. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/**
 * Says what isn't on the server yet: that the app is offline and how old its figures are,
 * how many entries are waiting, and which ones the server refused.
 * `onGoLive`: the connection is back, but the page has to be opened again by hand.
 */
export function AppBanner({ userId, onGoLive }: { userId: string; onGoLive?: () => void }) {
  const isOffline = useOffline();
  const offlineApp = useIsOfflineApp();
  const now = useNow();
  const { copy, outbox, stuck } = useOfflineState();
  const [open, setOpen] = useState(false);

  const mine = outbox.filter((e) => e.userId === userId);
  const waiting = mine.filter((e) => e.state === "waiting").length;
  const rejected = mine.filter((e) => e.state === "rejected");

  let message: React.ReactNode = null;
  if (onGoLive) {
    message = (
      <button type="button" onClick={onGoLive} className="pointer-events-auto flex items-center gap-2">
        <RefreshCw className="size-4 shrink-0" aria-hidden />
        Back online. Tap to update
      </button>
    );
  } else if (offlineApp || isOffline) {
    const details = offlineApp
      ? [copy && `Updated ${formatAgo(copy.syncedAt, now)}`, waiting > 0 && `${waiting} waiting`].filter(Boolean).join(" · ")
      : usesOutbox()
        ? "New entries are kept on this device"
        : "Keep the app open to save";
    message = (
      <>
        <WifiOff className="size-4 shrink-0" aria-hidden />
        {["Offline", details].filter(Boolean).join(" · ")}
      </>
    );
  } else if (waiting > 0 && stuck) {
    message = (
      <>
        <RefreshCw className="size-4 shrink-0" aria-hidden />
        {entries(waiting)} waiting to sync
      </>
    );
  }

  return (
    <>
      <BannerPill>{message}</BannerPill>
      {rejected.length > 0 && (
        <BannerPill raised={message !== null} tone="alert">
          <button type="button" onClick={() => setOpen(true)} className="pointer-events-auto flex items-center gap-2">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {entries(rejected.length)} couldn’t be saved
          </button>
        </BannerPill>
      )}
      <ContactSheet
        open={open && rejected.length > 0}
        onOpenChange={setOpen}
        title="Not saved yet"
        description="These entries are only on this device and don’t count in your balances. Fix them, or remove them."
      >
        {() => <Rejected entries={rejected} onFix={() => setOpen(false)} />}
      </ContactSheet>
    </>
  );
}

function Rejected({ entries, onFix }: { entries: OutboxEntry[]; onFix: () => void }) {
  const { open } = useQuickAdd();
  const { copy } = useOfflineState();
  const [removing, setRemoving] = useState<OutboxEntry | null>(null);
  const today = todayInDhaka();

  const describe = ({ input }: OutboxEntry) => {
    const id = "contactId" in input ? input.contactId : null;
    const name = copy?.snapshot.contacts.find((c) => c.id === id)?.name;
    return [KIND[input.kind], name, input.note].filter(Boolean).join(" · ");
  };

  return (
    <>
      <ul className="flex flex-col gap-2">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-3 rounded-lg bg-sunken p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold">{describe(entry)}</span>
                <span className="text-xs text-muted-foreground">{formatDayLabel(entry.input.date, today)}</span>
              </div>
              <span className="tabular shrink-0 text-sm font-bold">{formatMoney(entry.input.amount)}</span>
            </div>
            <p className="text-[13px] font-medium text-give">{entry.error}</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRemoving(entry)} className={button.danger}>
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  onFix();
                  open({ edit: editFromOutbox(entry) });
                }}
                className={button.primary}
              >
                Fix
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDelete
        local
        open={removing !== null}
        onOpenChange={(next) => !next && setRemoving(null)}
        title="Remove this entry?"
        description="It was never saved, so this can’t be undone."
        consequences={removing ? [`${describe(removing)}, ${formatMoney(removing.input.amount)}.`] : []}
        confirmLabel="Remove entry"
        onConfirm={async () => {
          if (removing) await discardEntry(removing.id);
          toast.success("Entry removed");
        }}
      />
    </>
  );
}
