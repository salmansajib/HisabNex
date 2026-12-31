/** What the device and the server say to each other. Used on both sides. */
import type { Snapshot } from "@/lib/data/derive";
import type { EntryInput } from "@/lib/validations/entry";

export const SNAPSHOT_URL = "/api/offline/snapshot";
export const ENTRIES_URL = "/api/offline/entries";

/** The most entries in one request. */
export const BATCH = 50;

export type SnapshotReply = { userId: string; name: string | null; snapshot: Snapshot };

/** An entry as it is sent. `id` stays the same however often it is sent. */
export type SentEntry = { id: string; /** ISO time it was added on the device. */ createdAt: string; input: EntryInput };

/** `userId` is who added the entries: they are refused when someone else is signed in. */
export type EntriesRequest = { userId: string; entries: SentEntry[] };

/** An entry without a result wasn't handled, and has to be sent again. */
export type EntryResult = { id: string; status: "saved" } | { id: string; status: "rejected"; error: string };
export type EntriesReply = { results: EntryResult[] };
