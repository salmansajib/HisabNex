import { cn } from "@/lib/utils";

/**
 * Label that appears beside an icon button on hover or keyboard focus: above it, or `below`.
 * Put it inside an element with the `group` and `relative` classes. It is decorative
 * (aria-hidden): the icon itself carries the same name as its aria-label.
 */
export function IconTooltip({
  children,
  below = false,
  className,
}: {
  children: React.ReactNode;
  below?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-md bg-foreground px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-background opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-data-[state=open]:hidden group-focus-visible:opacity-100",
        below ? "top-full mt-2" : "bottom-full mb-3",
        className,
      )}
    >
      {children}
    </span>
  );
}
