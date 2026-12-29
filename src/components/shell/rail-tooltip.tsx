import { cn } from "@/lib/utils";

/**
 * Label that appears beside an icon button on hover or keyboard focus: to the right of a
 * sidebar rail icon, or `below` an icon in a row.
 * Put it inside an element with the `group` and `relative` classes. It is decorative
 * (aria-hidden): the icon itself carries the same name as its aria-label.
 */
export function RailTooltip({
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
        "pointer-events-none absolute z-50 rounded-md bg-foreground px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-background opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-data-[state=open]:hidden group-focus-visible:opacity-100",
        below ? "top-full left-1/2 mt-2 -translate-x-1/2" : "top-1/2 left-full ml-3 -translate-y-1/2",
        className,
      )}
    >
      {children}
    </span>
  );
}
