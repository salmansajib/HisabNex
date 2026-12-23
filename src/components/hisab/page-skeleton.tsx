/** Placeholder while a screen's data loads. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Loading">
      <div className="h-10 w-40 animate-pulse rounded-full bg-sunken" />
      <div className="glass h-44 animate-pulse rounded-xl" />
      <div className="glass h-72 animate-pulse rounded-xl" />
    </div>
  );
}
