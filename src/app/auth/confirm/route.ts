import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { startSession } from "@/lib/auth/session";
import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * Where confirmation and password reset emails land. Handles both link styles Supabase sends:
 * `?code=` (default template, PKCE) and `?token_hash=&type=` (custom template).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient({ keep: false });
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  // An emailed link never keeps you signed in, whatever the last session here did.
  if (ok) ok = await startSession(supabase, false);

  // `next` may carry its own query string, so resolve it as a URL rather than a pathname.
  const failed = next === "/reset-password" ? "/forgot-password?error=link" : "/login?error=link";
  return NextResponse.redirect(new URL(ok ? next : failed, request.url));
}
