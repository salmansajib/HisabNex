/**
 * A category or avatar color, pulled toward the current theme. Use it wherever one is
 * drawn; the saved color itself never changes. No color gives a neutral grey.
 */
export const themed = (color: string | null | undefined) =>
  `color-mix(in oklab, var(--tint) var(--tint-amount), ${color ?? "#737373"})`;

/** How much of --mark each rank keeps; the rest is the card behind it. The biggest part is --lit, the same color in most themes. */
const SHADES = [100, 76, 58, 45, 36];

/**
 * A shade of the accent for the biggest (0), second biggest (1) … part of a
 * chart. Smaller parts are fainter, so the ring reads in order.
 */
export const chartShade = (rank: number) =>
  rank === 0 ? "var(--lit)" : `color-mix(in oklab, var(--mark) ${SHADES[Math.min(rank, SHADES.length - 1)]}%, var(--card))`;
