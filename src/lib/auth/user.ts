import "server-only";

import { io } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type CurrentUser = { id: string; email: string; name: string | null };

/**
 * The signed-in user, or null. Reads the session cookie, so with Cache
 * Components the caller must sit behind a <Suspense> boundary.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured) return null;
  // Request-time only: the session check compares the token's expiry with the clock.
  await io();
  const supabase = await createClient();
  // getClaims() verifies the JWT signature; getSession() would trust the cookie as-is.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const meta = (claims.user_metadata ?? {}) as { full_name?: unknown };
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    name: typeof meta.full_name === "string" && meta.full_name.trim() ? meta.full_name.trim() : null,
  };
}
