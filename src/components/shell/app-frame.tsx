/** The space every page sits in, above the dock. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh px-4 pt-6 pb-[calc(var(--dock-clear)+1.5rem)] md:px-8 md:pt-4">
      <main className="mx-auto w-full max-w-[1440px] min-w-0">{children}</main>
    </div>
  );
}
