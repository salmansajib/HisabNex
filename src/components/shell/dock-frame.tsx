import { cn } from "@/lib/utils";

/**
 * Holds a `dock` at the bottom of the screen. The space around it lets clicks through.
 * How much room it takes is `--dock-clear` in globals.css.
 */
export function DockFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-(--dock-gap) *:pointer-events-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}
