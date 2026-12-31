/**
 * What the device keeps, in IndexedDB. Two things:
 * - the copy: the user's rows as they were at the last sync, for reading offline;
 * - the outbox: entries added here that the server hasn't confirmed yet.
 * Only used with "Keep me signed in". The service worker reads this file too.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type { Snapshot } from "@/lib/data/derive";
import type { SentEntry } from "./protocol";

/** Raise this when `Copy` changes shape. An older copy is then ignored until the next sync. */
const FORMAT = 1;

export type Copy = {
  format: number;
  userId: string;
  name: string | null;
  /** When it was fetched, by this device's clock (ms). */
  syncedAt: number;
  snapshot: Snapshot;
};

export type OutboxEntry = SentEntry & {
  userId: string;
  /**
   * - `waiting`: to be sent;
   * - `sent`: saved on the server, but the copy is older than that, so it still counts here;
   * - `rejected`: the server will never take it as it is. The user has to fix or remove it.
   */
  state: "waiting" | "sent" | "rejected";
  error?: string;
};

interface Schema extends DBSchema {
  copy: { key: "copy"; value: Copy };
  outbox: { key: string; value: OutboxEntry };
}

let opening: Promise<IDBPDatabase<Schema>> | null = null;

function database() {
  opening ??= openDB<Schema>("hisabnex-offline", 1, {
    upgrade(db) {
      db.createObjectStore("copy");
      db.createObjectStore("outbox", { keyPath: "id" });
    },
    // Lets a newer version of the app in another tab change the database.
    blocking: () => close(),
    terminated: () => {
      opening = null;
    },
  }).catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

function close() {
  void opening?.then((db) => db.close());
  opening = null;
}

export async function readCopy(): Promise<Copy | null> {
  const copy = await (await database()).get("copy", "copy");
  return copy?.format === FORMAT ? copy : null;
}

/** In the order they were added. */
export async function readOutbox(): Promise<OutboxEntry[]> {
  const entries = await (await database()).getAll("outbox");
  return entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** Resolves once the entry is safely on the device. */
export async function putEntry(entry: OutboxEntry) {
  await (await database()).put("outbox", entry);
}

export async function removeEntryFromOutbox(id: string) {
  await (await database()).delete("outbox", id);
}

/**
 * Saves a new copy. `included` are the sent entries it already holds: they leave the outbox in
 * the same step, so a balance never counts one twice or, for a moment, not at all.
 */
export async function writeCopy(copy: Omit<Copy, "format">, included: string[]) {
  const tx = (await database()).transaction(["copy", "outbox"], "readwrite");
  await Promise.all([
    tx.objectStore("copy").put({ ...copy, format: FORMAT }, "copy"),
    ...included.map((id) => tx.objectStore("outbox").delete(id)),
    tx.done,
  ]);
}

/** Forgets the rows. Entries that were never sent stay, for when the same user signs in again. */
export async function clearCopy() {
  await (await database()).clear("copy");
}

/** Forgets everything. */
export async function clearAll() {
  const tx = (await database()).transaction(["copy", "outbox"], "readwrite");
  await Promise.all([tx.objectStore("copy").clear(), tx.objectStore("outbox").clear(), tx.done]);
}
