import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { KEEP_COOKIE } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/server";

/**
 * Where the app sends a session that is past its limits: clears the cookies and opens
 * the sign-in page. A session that is still live is left alone, so a link to this
 * address can't sign anyone out.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    const { data: live, error } = await supabase.rpc("session_is_live");
    if (error) throw new Error(error.message);
    if (live) return NextResponse.redirect(new URL("/dashboard", request.url));
    await supabase.auth.signOut({ scope: "local" });
  }

  (await cookies()).delete(KEEP_COOKIE);
  return NextResponse.redirect(new URL("/login?error=ended", request.url));
}
