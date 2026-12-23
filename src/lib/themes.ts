/**
 * The color themes people can choose from. The colors themselves are in `globals.css`,
 * under `[data-theme="<id>"]`.
 *
 * "light" and "dark" keep those ids because next-themes uses them to match the device
 * until someone picks a theme.
 */
export const THEMES = [
  { id: "light", name: "Paper", tone: "light", page: "#efefef" },
  { id: "lavender", name: "Lavender", tone: "light", page: "#ebe7f5" },
  { id: "sand", name: "Sand", tone: "light", page: "#f1e9da" },
  { id: "blossom", name: "Blossom", tone: "light", page: "#f7e6ec" },
  { id: "dark", name: "Lime", tone: "dark", page: "#0a0a0a" },
  { id: "ocean", name: "Ocean", tone: "dark", page: "#081220" },
  { id: "plum", name: "Plum", tone: "dark", page: "#140a1c" },
  { id: "ember", name: "Ember", tone: "dark", page: "#150d08" },
] as const;

export const THEME_IDS: string[] = THEMES.map((t) => t.id);

/** The theme with this id; Paper if there is none, as in `globals.css`. */
export function findTheme(id: string | undefined) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Whether a theme has a light or a dark page, for libraries that only know those two. */
export const themeTone = (id: string | undefined) => findTheme(id).tone;

/**
 * A category or avatar color, pulled toward the current theme. Use it wherever one is
 * drawn; the saved color itself never changes. No color gives a neutral grey.
 */
export const themed = (color: string | null | undefined) =>
  `color-mix(in oklab, var(--tint) var(--tint-amount), ${color ?? "#737373"})`;
