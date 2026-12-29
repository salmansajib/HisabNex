import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/types/database";
import { KEEP_COOKIE, sessionCookie } from "./cookies";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Pass `keep` when starting a session, to say whether it outlives the browser window.
 */
export async function createClient({ keep }: { keep?: boolean } = {}) {
  const cookieStore = await cookies();
  const keeps = keep ?? cookieStore.has(KEEP_COOKIE);

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, sessionCookie(keeps, options)),
          );
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Safe to ignore: src/proxy.ts refreshes the session.
        }
      },
    },
  });
}
