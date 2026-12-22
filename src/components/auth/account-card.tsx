import { LogOut } from "lucide-react";

import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { RailTooltip } from "@/components/shell/rail-tooltip";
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
 * `compact` is the slim sidebar rail version (avatar over a sign-out button);
 * the full one sits in Settings.
 */
export async function AccountCard({ compact = false }: { compact?: boolean }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const label = user.name ?? user.email;

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-2">
        <span className="group relative flex size-9 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-foreground">
          <span className="sr-only">Signed in as {label}</span>
          <span aria-hidden>{initials(label)}</span>
          <RailTooltip>{label}</RailTooltip>
        </span>
        <form action={signOut}>
          <button
            type="submit"
            aria-label="Sign out"
            className="group relative flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground"
          >
            <LogOut className="size-4" aria-hidden />
            <RailTooltip>Sign out</RailTooltip>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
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
          className="flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  );
}

export function AccountCardSkeleton({ compact = false }: { compact?: boolean }) {
  return <div className={cn("animate-pulse rounded-full bg-muted", compact ? "size-9" : "h-9")} />;
}
