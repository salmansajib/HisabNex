/** Writes entries that were added on a device, perhaps long ago and without a connection. */
import "server-only";

import { z } from "zod";

import { touchSession } from "@/lib/auth/session";
import type { EntryResult } from "@/lib/offline/protocol";
import { createClient } from "@/lib/supabase/server";
import { entrySchema } from "@/lib/validations/entry";

const sentSchema = z.object({ id: z.guid(), createdAt: z.iso.datetime(), input: entrySchema });

/** Why the database will never take an entry, by error code. Anything else is worth another try. */
const REFUSED: Record<string, string> = {
  P0001: "That person no longer exists", // The trigger that checks the contact's owner.
  "23503": "That category no longer exists",
};
const isBadData = (code = "") => code.startsWith("22") || code.startsWith("23");

/** Null when nobody with a live session is signed in; "other" when it isn't who added the entries. */
export async function syncEntries(userId: string, entries: unknown[]): Promise<EntryResult[] | "other" | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;
  if (data.claims.sub !== userId) return "other";
  if (!(await touchSession(supabase))) return null;

  const results: EntryResult[] = [];
  // One at a time, in the order they were added.
  for (const raw of entries) {
    const parsed = sentSchema.safeParse(raw);
    if (!parsed.success) {
      const id = z.object({ id: z.string() }).safeParse(raw).data?.id;
      if (id) results.push({ id, status: "rejected", error: parsed.error.issues[0]?.message ?? "Check the entry" });
      continue;
    }
    const { id, createdAt, input } = parsed.data;
    const { error } = await supabase.rpc("sync_entry", {
      p_entry_id: id,
      p_kind: input.kind,
      p_amount: input.amount,
      p_date: input.date,
      p_created_at: createdAt,
      p_note: input.note || null,
      p_contact_id: "contactId" in input ? input.contactId : null,
      p_category_id: "categoryId" in input ? input.categoryId : null,
      p_payment_method: input.kind === "expense" ? input.paymentMethod : null,
    });
    if (!error) {
      results.push({ id, status: "saved" });
      continue;
    }
    console.error("[data] sync entry:", error.code, error.message);
    const reason = REFUSED[error.code] ?? (isBadData(error.code) ? "This entry couldn’t be saved. Check it and try again." : null);
    // The database can't be reached or is busy: leave this one and the rest for later.
    if (!reason) break;
    results.push({ id, status: "rejected", error: reason });
  }
  return results;
}
