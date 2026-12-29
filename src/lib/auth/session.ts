import "server-only";

import { cookies } from "next/headers";

import { KEEP_COOKIE, sessionCookie } from "@/lib/supabase/cookies";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Starts the time limits of a session that just began; without this the database
 * refuses it. If that fails the session is closed again and this returns false.
 * Only for Server Actions and Route Handlers, since it sets a cookie.
 */
export async function startSession(supabase: Client, keep: boolean): Promise<boolean> {
  const { data: live, error } = await supabase.rpc("start_session", { p_keep: keep });
  if (error || !live) {
    console.error("startSession: could not start the session", error?.message);
    await supabase.auth.signOut({ scope: "local" });
    return false;
  }

  const store = await cookies();
  if (keep) store.set(KEEP_COOKIE, "1", sessionCookie(true));
  else store.delete(KEEP_COOKIE);
  return true;
}

/** Counts as use of the app. False when the session has ended. */
export async function touchSession(supabase: Client): Promise<boolean> {
  const { data, error } = await supabase.rpc("touch_session");
  if (error) throw new Error(error.message);
  return data;
}
