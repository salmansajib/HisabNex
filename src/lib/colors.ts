/**
 * A category or avatar color, pulled toward the current theme. Use it wherever one is
 * drawn; the saved color itself never changes. No color gives a neutral grey.
 */
export const themed = (color: string | null | undefined) =>
  `color-mix(in oklab, var(--tint) var(--tint-amount), ${color ?? "#737373"})`;
