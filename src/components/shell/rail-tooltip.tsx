/**
 * Label that appears to the right of a sidebar rail icon on hover or keyboard focus.
 * Put it inside an element with the `group` and `relative` classes. It is decorative
 * (aria-hidden): the icon itself carries the same name as its aria-label.
 */
export function RailTooltip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-md bg-foreground px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-background opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-data-[state=open]:hidden group-focus-visible:opacity-100 motion-reduce:transition-none"
    >
      {children}
    </span>
  );
}
