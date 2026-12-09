import { LogOut } from "lucide-react";

import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { cn } from "@/lib/utils";

const initials = (s: string) =>
  s
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/**
 * Who is signed in, plus Sign out. Reads the session, so render it inside <Suspense>.
 * `compact` is the sidebar version; the full one sits in Settings.
 */
export async function AccountCard({ compact = false }: { compact?: boolean }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const label = user.name ?? user.email;

  return (
    <div className={cn("flex items-center gap-3", compact ? "px-1" : "")}>
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[13px] font-bold text-primary"
      >
        {initials(label)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{label}</span>
        {user.name && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
      </div>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            compact ? "size-9" : "h-9 px-3.5 text-[13px] font-semibold",
          )}
        >
          <LogOut className="size-4" aria-hidden />
          {!compact && "Sign out"}
        </button>
      </form>
    </div>
  );
}

export function AccountCardSkeleton() {
  return <div className="h-9 animate-pulse rounded-full bg-muted" />;
}
