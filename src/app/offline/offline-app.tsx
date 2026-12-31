"use client";

import { CloudOff } from "lucide-react";
import { usePathname } from "next/navigation";
import { useOffline } from "next/offline";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Card, PageHeader } from "@/components/hisab/bits";
import { ExpensesView } from "@/components/hisab/expenses-view";
import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { AppBanner } from "@/components/offline/app-banner";
import { OfflineAppContext } from "@/components/offline/connection";
import { appLink, useNotice } from "@/components/offline/offline-app-link";
import { OpenQuickAddFromUrl } from "@/components/quick-add/open-from-url";
import { QuickAddProvider } from "@/components/quick-add/quick-add-context";
import { QuickAddSheetLoader } from "@/components/quick-add/quick-add-sheet-loader";
import { ContactScreen } from "@/components/screens/contact-screen";
import { HomeScreen } from "@/components/screens/home-screen";
import { LedgerScreen } from "@/components/screens/ledger-screen";
import { AppFrame } from "@/components/shell/app-frame";
import { Dock } from "@/components/shell/dock";
import { allExpenses, contactsWithBalances, hourInDhaka, quickAddOptions, todayInDhaka, type Snapshot } from "@/lib/data/derive";
import type { Copy, OutboxEntry } from "@/lib/offline/db";
import { isCopyFresh, withOutbox } from "@/lib/offline/merge";
import { useOfflineState } from "@/lib/offline/store";
import { onSync, setSession, sync } from "@/lib/offline/sync";
import { button } from "@/lib/ui";

const never = () => () => {};

export function OfflineApp() {
  // The stored page is the same for every address, so it can't know which screen this is until it runs.
  const running = useSyncExternalStore(never, () => true, () => false);
  const { ready, copy, outbox } = useOfflineState();

  if (!running || !ready) {
    return (
      <AppFrame>
        <PageSkeleton />
      </AppFrame>
    );
  }
  return <FromDevice copy={copy} outbox={outbox} />;
}

/** Only ever runs in the browser, so it may read the clock. */
function FromDevice({ copy, outbox }: { copy: Copy | null; outbox: OutboxEntry[] }) {
  const { now, today, hour } = useClock();
  if (!copy || !isCopyFresh(copy, now)) return <NothingToShow expired={copy !== null} />;
  return (
    <OfflineAppContext value>
      <Screens copy={copy} outbox={outbox} today={today} hour={hour} />
    </OfflineAppContext>
  );
}

/** Renewed when the user comes back, so a phone that slept overnight doesn't still show yesterday. */
function useClock() {
  const read = () => ({ now: Date.now(), today: todayInDhaka(), hour: hourInDhaka() });
  const [clock, setClock] = useState(read);
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && setClock(read());
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  return clock;
}

function Screens({ copy, outbox, today, hour }: { copy: Copy; outbox: OutboxEntry[]; today: string; hour: number }) {
  const snapshot = useMemo(() => withOutbox(copy, outbox), [copy, outbox]);
  const options = useMemo(() => quickAddOptions(snapshot, today), [snapshot, today]);
  const { stuck, goLive } = useGoLive(copy.userId);
  useLocalLinks();
  useNotice("It will sync when you’re online.");

  return (
    <QuickAddProvider options={options}>
      <AppFrame>
        <Suspense fallback={<PageSkeleton />}>
          <Screen snapshot={snapshot} today={today} hour={hour} name={copy.name} />
        </Suspense>
      </AppFrame>
      <Dock />
      <QuickAddSheetLoader />
      <Suspense>
        <OpenQuickAddFromUrl />
      </Suspense>
      <AppBanner userId={copy.userId} onGoLive={stuck ? goLive : undefined} />
    </QuickAddProvider>
  );
}

function Screen({ snapshot, today, hour, name }: { snapshot: Snapshot; today: string; hour: number; name: string | null }) {
  const [, page, id] = usePathname().split("/");
  const contact = useMemo(() => (id ? contactsWithBalances(snapshot).find((c) => c.id === id) : undefined), [snapshot, id]);

  switch (page) {
    case "ledger":
      if (!id) return <LedgerScreen snapshot={snapshot} today={today} />;
      if (contact) return <ContactScreen key={id} snapshot={snapshot} contact={contact} today={today} />;
      return <Unavailable title="Ledger">This person isn’t in the copy on this device. They may be new or deleted.</Unavailable>;
    case "expenses":
      return <ExpensesView expenses={allExpenses(snapshot)} categories={snapshot.categories} today={today} />;
    case "settings":
      return <Unavailable title="Settings">Settings need a connection. You can still see your figures and add entries.</Unavailable>;
    default:
      return <HomeScreen snapshot={snapshot} today={today} hour={hour} name={name} />;
  }
}

function Unavailable({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} />
      <Card>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <CloudOff className="size-6 text-muted-foreground" aria-hidden />
          <p className="max-w-sm text-sm text-muted-foreground">{children}</p>
        </div>
      </Card>
    </div>
  );
}

/** Nothing on this device, or nothing that may still be shown. */
function NothingToShow({ expired }: { expired: boolean }) {
  useEffect(() => {
    const reload = () => window.location.reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="glass-card flex w-full max-w-sm flex-col items-center gap-4 rounded-xl p-6 text-center">
        <CloudOff className="size-8 text-muted-foreground" aria-hidden />
        <h1 className="text-xl font-bold tracking-tight">You’re offline</h1>
        <p className="text-sm text-muted-foreground">
          {expired
            ? "It has been a week since HisabNex last synced, so your figures are hidden. Connect once to see them again. Entries that are waiting are safe."
            : "HisabNex needs a connection to load your ledger."}
        </p>
        <button type="button" onClick={() => window.location.reload()} className={`${button.primary} w-full`}>
          Try again
        </button>
      </div>
    </main>
  );
}

/** Links switch the screen here, because the pages they point to can't be loaded. */
function useLocalLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const href = appLink(event);
      if (!href) return;
      event.preventDefault();
      if (href === window.location.pathname + window.location.search) return;
      window.history.pushState(null, "", href);
      window.scrollTo(0, 0);
    };
    // On the window and on the way down, so it comes before the links' own handlers.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);
}

const LAST_LIVE = "hisabnex-went-live";
/** On a slow connection the live page can end up here again. Within this time the user decides. */
const AGAIN_MS = 60_000;

/** Back to the live app as soon as the server answers, but never while something is open. */
function useGoLive(userId: string) {
  const isOffline = useOffline();
  const [stuck, setStuck] = useState(false);
  const waiting = useRef<number>(undefined);

  const goLive = useCallback(() => {
    sessionStorage.setItem(LAST_LIVE, String(Date.now()));
    // Someone can open /offline itself.
    if (window.location.pathname === "/offline") window.location.replace("/dashboard");
    else window.location.reload();
  }, []);

  useEffect(() => {
    setSession({ userId, keep: true });
    const stop = onSync((outcome) => {
      if (outcome === "offline") return;
      window.clearInterval(waiting.current);
      if (Date.now() - Number(sessionStorage.getItem(LAST_LIVE) ?? 0) < AGAIN_MS) return setStuck(true);
      const check = () => {
        if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
        window.clearInterval(waiting.current);
        goLive();
      };
      waiting.current = window.setInterval(check, 1000);
      check();
    });
    const onVisible = () => document.visibilityState === "visible" && void sync();
    const onOnline = () => void sync();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      stop();
      window.clearInterval(waiting.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [userId, goLive]);

  // On opening, and again when Next.js finds that the server can be reached.
  useEffect(() => {
    if (!isOffline) void sync();
  }, [isOffline, userId]);

  return { stuck, goLive };
}
