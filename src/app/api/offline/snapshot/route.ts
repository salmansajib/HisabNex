import { cookies } from "next/headers";

import { getCurrentUser } from "@/lib/auth/user";
import { readSnapshot } from "@/lib/data";
import type { SnapshotReply } from "@/lib/offline/protocol";
import { KEEP_COOKIE } from "@/lib/supabase/cookies";

const headers = { "Cache-Control": "private, no-store" };

/** All of the user's rows, for the copy that a device keeps. Only with "Keep me signed in". */
export async function GET() {
  if (!(await cookies()).has(KEEP_COOKIE)) return Response.json({ error: "keep" }, { status: 403, headers });
  const [rows, user] = await Promise.all([readSnapshot(), getCurrentUser()]);
  if (!rows || !user) return Response.json({ error: "session" }, { status: 401, headers });
  return Response.json({ userId: rows.userId, name: user.name, snapshot: rows.snapshot } satisfies SnapshotReply, { headers });
}
