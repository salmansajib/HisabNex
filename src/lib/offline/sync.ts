/**
 * Sends the outbox and refreshes the copy. iPhones have no background sync, so this only
 * runs while the app is open: when it opens, when the connection or the user comes back,
 * and after every save.
 */
import type { EntryInput } from "@/lib/validations/entry";
import { clearAll, clearCopy, putEntry, readOutbox, removeEntryFromOutbox, writeCopy, type OutboxEntry } from "./db";
import { BATCH, ENTRIES_URL, SNAPSHOT_URL, type EntriesReply, type EntriesRequest, type SnapshotReply } from "./protocol";
import { changed, setStuck } from "./store";

/** Who is signed in here. `keep`: "Keep me signed in" is on, so this device may hold a copy. */
export type Session = { userId: string; keep: boolean };
let session: Session | null = null;

export const setSession = (next: Session | null) => {
  session = next;
};

/** New entries go through the outbox only where a copy may be kept. */
export const usesOutbox = () => session?.keep === true;

const TIMEOUT_MS = 20_000;

/** One tab, and one task, at a time. */
function locked<T>(task: () => Promise<T>): Promise<T> {
  // Only on HTTPS and localhost, so not on a phone that tests the dev server over the local network.
  return navigator.locks ? (navigator.locks.request("hisabnex-sync", task) as Promise<T>) : task();
}

/** `ok`: everything that could be sent was. `offline`: try again later. `ended`: sign in first. */
export type Outcome = "ok" | "offline" | "ended";

async function push(userId: string): Promise<{ outcome: Outcome; sent: number }> {
  let sent = 0;
  for (;;) {
    const waiting = (await readOutbox()).filter((e) => e.state === "waiting" && e.userId === userId).slice(0, BATCH);
    if (waiting.length === 0) return { outcome: "ok", sent };

    let reply: EntriesReply;
    try {
      const response = await fetch(ENTRIES_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          entries: waiting.map(({ id, createdAt, input }) => ({ id, createdAt, input })),
        } satisfies EntriesRequest),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // 409: someone else is signed in. The entries wait for their owner.
      if (response.status === 401 || response.status === 409) return { outcome: "ended", sent };
      if (!response.ok) return { outcome: "offline", sent };
      reply = await response.json();
    } catch {
      return { outcome: "offline", sent };
    }

    // Signed out while this was on its way: nothing may be written to the device any more.
    if (session?.userId !== userId) return { outcome: "ended", sent };
    const byId = new Map(waiting.map((e) => [e.id, e]));
    for (const result of reply.results) {
      const entry = byId.get(result.id);
      if (!entry) continue;
      if (result.status === "saved") {
        sent++;
        await putEntry({ ...entry, state: "sent" });
      } else {
        await putEntry({ ...entry, state: "rejected", error: result.error });
      }
    }
    await changed();
    // The server stopped halfway. Leave the rest for the next try, or this could go on forever.
    if (reply.results.length < waiting.length) return { outcome: "offline", sent };
  }
}

async function pull(userId: string): Promise<Outcome> {
  // Read before asking: what was sent by now is in the answer.
  const sent = (await readOutbox()).filter((e) => e.state === "sent").map((e) => e.id);
  let reply: SnapshotReply;
  try {
    const response = await fetch(SNAPSHOT_URL, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 401) return "ended";
    if (response.status === 403) {
      await clearCopy();
      await changed();
      return "ended";
    }
    if (!response.ok) return "offline";
    reply = await response.json();
  } catch {
    return "offline";
  }
  // Signed out, or someone else signed in, while this was on its way.
  if (session?.userId !== userId || reply.userId !== userId) return "ended";
  await writeCopy({ userId, name: reply.name, syncedAt: Date.now(), snapshot: reply.snapshot }, sent);
  await changed();
  return "ok";
}

let retry: ReturnType<typeof setTimeout> | undefined;
let tries = 0;

/** Tries again by itself after 5, 10, 20… seconds, at most every 5 minutes. */
function later() {
  retry = setTimeout(() => void sync(), Math.min(5_000 * 2 ** tries++, 300_000));
}

/** Called after every sync, with how many entries it saved on the server. */
type SyncListener = (outcome: Outcome, sent: number) => void;
const syncListeners = new Set<SyncListener>();
export function onSync(listener: SyncListener) {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

function finish(outcome: Outcome, sent: number) {
  setStuck(outcome === "offline");
  clearTimeout(retry);
  if (outcome === "offline") later();
  else tries = 0;
  syncListeners.forEach((listener) => listener(outcome, sent));
}

/** Sends what is waiting, then refreshes the copy. Never throws. */
export async function sync(): Promise<void> {
  const current = session;
  if (!current) return;
  try {
    const { outcome, sent } = await locked(async () => {
      const pushed = await push(current.userId);
      if (pushed.outcome !== "ok" || !current.keep) return pushed;
      return { outcome: await pull(current.userId), sent: pushed.sent };
    });
    if (session === current) finish(outcome, sent);
  } catch (error) {
    console.error("offline: sync failed", error);
  }
}

/** How long the form waits for the server before it says the entry is on the device. */
const SAVE_WAIT_MS = 8_000;

export type SaveResult = { status: "saved" | "waiting" } | { status: "rejected"; error: string };

/**
 * Puts a new entry on the device, then sends it. Resolves when the server has it, or with
 * "waiting" when that takes too long. Throws only if it couldn't be put on the device.
 */
export async function addEntry(id: string, input: EntryInput): Promise<SaveResult> {
  if (!session) throw new Error("not signed in");
  const { userId } = session;
  // Not behind the lock: the entry has to be on the device even while a slow sync is running.
  await putEntry({ id, createdAt: new Date().toISOString(), input, userId, state: "waiting" });
  await changed();

  const sending = locked(() => push(userId)).then(({ outcome, sent }) => finish(outcome, sent));
  sending.catch((error) => console.error("offline: sending failed", error));
  await Promise.race([sending.catch(() => {}), new Promise((done) => setTimeout(done, SAVE_WAIT_MS))]);

  const entry = (await readOutbox()).find((e) => e.id === id);
  if (entry?.state === "waiting") return { status: "waiting" };
  if (entry?.state !== "rejected") return { status: "saved" };
  // Nothing is lost: the form is still open with all of it, and shows why.
  await removeEntryFromOutbox(id);
  await changed();
  return { status: "rejected", error: entry.error ?? "Check the entry" };
}

/** Takes an entry that wasn't saved off the device. False when it has been sent in the meantime. */
export function discardEntry(id: string): Promise<boolean> {
  return locked(async () => {
    const entry = (await readOutbox()).find((e) => e.id === id);
    const removable = entry !== undefined && entry.state !== "sent";
    if (removable) await removeEntryFromOutbox(id);
    await changed();
    return removable;
  });
}

const unsent = (entries: OutboxEntry[], userId: string) => entries.filter((e) => e.userId === userId && e.state !== "sent");

/** Before signing out: one last try to send. Says how many entries would be lost. */
export async function unsentAfterLastTry(): Promise<number> {
  const current = session;
  if (!current) return 0;
  try {
    if (unsent(await readOutbox(), current.userId).length > 0) await locked(() => push(current.userId));
    return unsent(await readOutbox(), current.userId).length;
  } catch {
    return 0;
  }
}

/** Signing out: nothing stays on the device, and a sync that is still running can't put it back. */
export async function forgetEverything() {
  session = null;
  clearTimeout(retry);
  await clearAll().catch((error) => console.error("offline: could not clear this device", error));
  await changed();
}

/** The sign-in page is open, so nobody is signed in: the copy goes, unsent entries stay for their owner. */
export async function forgetCopy() {
  session = null;
  clearTimeout(retry);
  try {
    await clearCopy();
  } catch {
    // No storage on this device, so there is nothing to clear.
  }
  await changed();
}
