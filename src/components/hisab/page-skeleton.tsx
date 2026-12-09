/** Placeholder while a screen's data loads. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading">
      <div className="h-10 w-40 animate-pulse rounded-full bg-muted" />
      <div className="glass h-44 animate-pulse rounded-[28px]" />
      <div className="glass-card h-72 animate-pulse rounded-3xl" />
    </div>
  );
}
