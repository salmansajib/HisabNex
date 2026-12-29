import { LogOut, MonitorSmartphone } from "lucide-react";

import { AccountMenu } from "@/components/auth/account-menu";
import { ChangePassword } from "@/components/auth/change-password";
import { signOut, signOutEverywhere } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { button } from "@/lib/ui";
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
 * `compact` is the sidebar version, a button that opens the account menu;
 * the full one sits in Settings and can also change the password.
 */
export async function AccountCard({ compact = false }: { compact?: boolean }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const label = user.name ?? user.email;

  if (compact) {
    return <AccountMenu label={label} email={user.email} initials={initials(label)} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-bold text-foreground"
        >
          {initials(label)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold">{label}</span>
          {user.name && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
        </div>
        <form action={signOut}>
          <button
            type="submit"
            aria-label="Sign out"
            title="Sign out"
            className={button.plain}
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
      <ChangePassword email={user.email} />
      <form action={signOutEverywhere} className="flex flex-col">
        <button type="submit" className={button.quiet}>
          <MonitorSmartphone className="size-4" aria-hidden />
          Sign out everywhere
        </button>
      </form>
    </div>
  );
}

export function AccountCardSkeleton({ compact = false }: { compact?: boolean }) {
  return <div className={cn("animate-pulse rounded-full bg-sunken", compact ? "size-11 lg:h-13 lg:w-full lg:rounded-lg" : "h-10")} />;
}
