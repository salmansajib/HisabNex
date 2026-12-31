import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { syncEntries } from "@/lib/data/sync";
import { BATCH, type EntriesReply } from "@/lib/offline/protocol";

const bodySchema = z.object({ userId: z.guid(), entries: z.array(z.unknown()).min(1).max(BATCH) });

/** Is the request from this site? Server Actions check the same thing by themselves. */
function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}

/**
 * Takes entries that were added on a device. A route and not a Server Action, because an
 * entry can wait through a new version of the app, and the ids of actions change with it.
 */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return Response.json({ error: "origin" }, { status: 403 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "body" }, { status: 400 });

  const results = await syncEntries(body.data.userId, body.data.entries);
  if (results === null) return Response.json({ error: "session" }, { status: 401 });
  if (results === "other") return Response.json({ error: "user" }, { status: 409 });
  if (results.some((r) => r.status === "saved")) revalidatePath("/", "layout");
  return Response.json({ results } satisfies EntriesReply);
}
