import { cn } from "@/lib/utils";

/**
 * The HisabNex mark, "Settled": one coin split between two people.
 * Both halves are the same shape, a quarter of the coin apart. Colors come from
 * --logo-ink and --logo-accent, so it follows the color theme.
 * Decorative by default: the name or the link around it carries the label.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="13 8 70 80" aria-hidden className={cn("shrink-0 overflow-visible", className)}>
      <path className="fill-logo-ink" d="M45 28.287A4 4 0 0 0 40.429 24.328A32 32 0 0 0 40.429 87.672A4 4 0 0 0 45 83.713Z" />
      <path className="fill-logo-accent" d="M51 12.287A4 4 0 0 1 55.571 8.328A32 32 0 0 1 55.571 71.672A4 4 0 0 1 51 67.713Z" />
    </svg>
  );
}

/**
 * Mark plus name. Set the size with a text size class: everything scales in em.
 * The dark half stands on the baseline and is as tall as the H (cap height 0.745em),
 * so the whole mark is 0.93em tall.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-[0.24em] font-extrabold tracking-[-0.045em]", className)}>
      <LogoMark className="h-[0.93em] w-auto" />
      HisabNex
    </span>
  );
}
