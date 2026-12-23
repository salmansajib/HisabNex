import "server-only";

import { io } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type CurrentUser = { id: string; email: string; name: string | null };

/** How a session opened from an emailed link is marked in its token. */
const EMAIL_LINK_METHODS = ["recovery", "otp", "magiclink"];
const RESET_WINDOW_SECONDS = 60 * 60;

/**
 * The signed-in user's email if they got in through an emailed link in the last
 * hour, else null. Only they may set a password without knowing the old one: an
 * open password session isn't enough. Reads the session, like getCurrentUser().
 */
export async function getResetEmail(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || typeof claims.email !== "string") return null;

  const now = Date.now() / 1000;
  const fresh = (claims.amr ?? []).some(
    (entry) =>
      typeof entry !== "string" &&
      EMAIL_LINK_METHODS.includes(entry.method) &&
      now - entry.timestamp < RESET_WINDOW_SECONDS,
  );
  return fresh ? claims.email : null;
}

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
