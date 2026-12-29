import type { CookieOptions } from "@supabase/ssr";

/**
 * Set while "Keep me signed in" is on. It only decides how long the browser holds on
 * to the cookies: the real limits are in the database (0003_session_limits.sql), so
 * changing it by hand gains nothing.
 */
export const KEEP_COOKIE = "hisabnex-keep";
const KEEP_SECONDS = 30 * 24 * 60 * 60;

/**
 * Options for every cookie that belongs to the session. Page scripts can't read them,
 * and without "Keep me signed in" they have no end date, so closing the browser drops
 * them. (Supabase's own default is readable by scripts and lasts 400 days.)
 */
export function sessionCookie(keep: boolean, options: CookieOptions = {}): CookieOptions {
  const removing = options.maxAge === 0;
  return {
    ...options,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: removing ? 0 : keep ? KEEP_SECONDS : undefined,
  };
}

/** Is this one of the cookies Supabase keeps the session in? Large ones are split into `.0`, `.1`… */
export const isSessionCookie = (name: string) => /^sb-.+-auth-token(\.\d+)?$/.test(name);
