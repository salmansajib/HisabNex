import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/types/database";
import { isSessionCookie, KEEP_COOKIE, sessionCookie } from "./cookies";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/** Routes that require a signed-in user. */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/ledger",
  "/expenses",
  "/categories",
  "/settings",
];

/**
 * Refreshes the Supabase auth session cookie on every request and
 * redirects signed-out users away from protected routes.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Keys are still placeholders: let the app run without auth.
  if (!isSupabaseConfigured) return response;

  const keep = request.cookies.has(KEEP_COOKIE);
  const hadSession = request.cookies.getAll().some(({ name }) => isSessionCookie(name));

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, sessionCookie(keep, options)),
        );
        // Keeps caches from storing a response that carries someone's session.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not put code between createServerClient and getClaims():
  // getClaims() verifies the JWT and refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  /** A redirect that keeps the session cookies and cache headers set above. */
  const redirectTo = (url: URL) => {
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    ["cache-control", "expires", "pragma"].forEach((key) => {
      const value = response.headers.get(key);
      if (value) redirect.headers.set(key, value);
    });
    return redirect;
  };

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    if (hadSession) url.searchParams.set("error", "ended");
    return redirectTo(url);
  }

  // Public sign-up is gone; old /signup links land on the sign-in page.
  if (pathname === "/signup" || (user && pathname === "/login")) {
    const url = request.nextUrl.clone();
    url.pathname = user ? "/dashboard" : "/login";
    url.search = "";
    return redirectTo(url);
  }

  return response;
}
