import { AccountSlot } from "@/components/shell/account-slot";
import { pageHeader } from "@/lib/ui";
import { cn } from "@/lib/utils";

/** Placeholder while a screen's data loads. Home opens with its greeting instead of a page title, and a contact's page is narrower. */
export function PageSkeleton({ home = false, contact = false }: { home?: boolean; contact?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-4", contact && "mx-auto w-full max-w-5xl")} aria-busy aria-label="Loading">
      <div className={cn(pageHeader, "justify-between")}>
        <div className={cn("animate-pulse rounded-full bg-sunken", home ? "h-11 w-56" : "h-10 w-40")} />
        <AccountSlot />
      </div>
      <div className="glass-card h-44 animate-pulse rounded-xl" />
      <div className="glass-card h-72 animate-pulse rounded-xl" />
    </div>
  );
}
