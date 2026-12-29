/**
 * The color themes people can choose from. The colors themselves are in `globals.css`,
 * under `[data-theme="<id>"]`.
 *
 * "light" and "dark" have those ids because next-themes uses them to match the device
 * until someone picks a theme.
 * `page` colors the phone's browser bar, so it is the color at the top of the screen.
 * The names are times of day and skies, never colors. The other ids are older names: they
 * are saved on people's devices, so renaming one would lose their choice.
 */
export const THEMES = [
  { id: "light", name: "Mist", tone: "light", page: "#f1f3f5" },
  { id: "blossom", name: "Dawn", tone: "light", page: "#f1f3f5" },
  { id: "noon", name: "Noon", tone: "light", page: "#8df0c0" },
  { id: "dark", name: "Nightfall", tone: "dark", page: "#07090b" },
  { id: "ocean", name: "Midnight", tone: "dark", page: "#07090b" },
  { id: "plum", name: "Eclipse", tone: "dark", page: "#07090b" },
  { id: "ember", name: "Sunset", tone: "dark", page: "#07090b" },
] as const;

export const THEME_IDS: string[] = THEMES.map((t) => t.id);

/** The theme with this id; Mist if there is none, as in `globals.css`. */
export function findTheme(id: string | undefined) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Ids that are no longer used, and the theme that took their place. Keep in step with `offline.html`. */
const REPLACED = { lavender: "light", sand: "blossom", nightfall: "dark", aurora: "dark", dusk: "ocean" };

/** Gives people who saved a replaced theme its successor. Must run before next-themes reads the choice. */
export const MOVE_REPLACED_THEMES = `try{var t=${JSON.stringify(REPLACED)}[localStorage.getItem("theme")];if(t)localStorage.setItem("theme",t)}catch(e){}`;

/** Whether a theme has a light or a dark page, for libraries that only know those two. */
export const themeTone = (id: string | undefined) => findTheme(id).tone;

/**
 * A category or avatar color, pulled toward the current theme. Use it wherever one is
 * drawn; the saved color itself never changes. No color gives a neutral grey.
 */
export const themed = (color: string | null | undefined) =>
  `color-mix(in oklab, var(--tint) var(--tint-amount), ${color ?? "#737373"})`;

/** How much of the theme's main color each rank keeps; the rest is the card behind it. */
const SHADES = [100, 76, 58, 45, 36];

/**
 * A shade of the theme's main color for the biggest (0), second biggest (1) … part of a
 * chart. Smaller parts are fainter, so the ring reads in order and matches every theme.
 */
export const chartShade = (rank: number) =>
  `color-mix(in oklab, var(--mark) ${SHADES[Math.min(rank, SHADES.length - 1)]}%, var(--card))`;
