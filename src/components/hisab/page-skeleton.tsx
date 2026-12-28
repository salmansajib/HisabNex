import { cn } from "@/lib/utils";

/** Placeholder while a screen's data loads. Home opens with its greeting instead of a page title. */
export function PageSkeleton({ home = false }: { home?: boolean }) {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading">
      <div className={cn("animate-pulse", "rounded-full bg-sunken", home ? "h-11 w-56" : "h-10 w-40")} />
      <div className="glass-card h-44 animate-pulse rounded-xl" />
      <div className="glass-card h-72 animate-pulse rounded-xl" />
    </div>
  );
}
