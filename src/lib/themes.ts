/**
 * The color themes people can choose from. The colors themselves are in `globals.css`,
 * under `[data-theme="<id>"]`; the offline page has its own copy.
 *
 * The first is the default, also for anyone whose saved theme no longer exists. In Auto, a
 * favorite that no longer exists becomes the first theme of its tone.
 * `page` colors the phone's browser bar, so it is the color at the top of the screen.
 * The names are times of day and skies, never colors. A `family` is one theme with several
 * backgrounds, shown as one card; those are named after what they feel like. The ids are saved
 * on people's devices, so renaming one would lose their choice.
 */
export const THEMES = [
  { id: "nightfall", name: "Nightfall", tone: "dark", page: "#07090b" },
  { id: "golden-hour", name: "Golden Hour", tone: "dark", page: "#0b0806" },
  { id: "blue-hour", name: "Blue Hour", tone: "dark", page: "#0d1a42" },
  { id: "starlight", name: "Starlight", tone: "dark", page: "#0d0d0f" },
  { id: "moonlight", name: "Moonlight", family: "Twilight", tone: "dark", page: "#2f3955" },
  { id: "velvet", name: "Velvet", family: "Twilight", tone: "dark", page: "#402d57" },
  { id: "graphite", name: "Graphite", family: "Twilight", tone: "dark", page: "#38373b" },
  { id: "clear-sky", name: "Clear Sky", tone: "light", page: "#0f4fe0" },
  { id: "silver-lining", name: "Silver Lining", tone: "light", page: "#cbd1d7" },
  { id: "monsoon", name: "Monsoon", tone: "light", page: "#032f2b" },
  { id: "daybreak", name: "Daybreak", tone: "light", page: "#07080a" },
  { id: "afterglow", name: "Horizon", family: "Afterglow", tone: "light", page: "#ccb0f7" },
  { id: "porcelain", name: "Porcelain", family: "Afterglow", tone: "light", page: "#b6c6f5" },
  { id: "nectar", name: "Nectar", family: "Afterglow", tone: "light", page: "#fee9dd" },
] as const satisfies readonly { id: string; name: string; family?: string; tone: Tone; page: string }[];

export type Tone = "light" | "dark";
export type ThemeId = (typeof THEMES)[number]["id"];

/** What people choose: light, dark or whatever the device is on, and a favorite theme for each. */
export type ThemeChoice = { mode: Tone | "auto" } & Record<Tone, ThemeId>;

/**
 * Where the choice is saved, in localStorage. `offline.html` reads it too.
 * `theme` is the one picked last. It is the only key older versions saved, and enough by itself.
 */
export const THEME_KEYS = { theme: "theme", auto: "theme-auto", light: "theme-light", dark: "theme-dark" } as const;

export const DEVICE_DARK = "(prefers-color-scheme: dark)";

const firstOf = (tone: Tone): ThemeId => THEMES.find((t) => t.tone === tone)!.id;

export const findTheme = (id: string | null | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0];

/** Reads the saved choice. `get` returns what is saved under a key. */
export function readThemeChoice(get: (key: string) => string | null): ThemeChoice {
  const theme = findTheme(get(THEME_KEYS.theme));
  const auto = get(THEME_KEYS.auto) === "on";
  const favorite = (tone: Tone): ThemeId => {
    const saved = THEMES.find((t) => t.id === get(THEME_KEYS[tone]) && t.tone === tone);
    if (theme.tone === tone && !(auto && saved)) return theme.id;
    return saved?.id ?? firstOf(tone);
  };
  return { mode: auto ? "auto" : theme.tone, light: favorite("light"), dark: favorite("dark") };
}

/** The theme a choice puts on screen. */
export const themeOf = ({ mode, ...favorites }: ThemeChoice, deviceDark: boolean) =>
  favorites[mode === "auto" ? (deviceDark ? "dark" : "light") : mode];

/**
 * Applies the saved theme while the HTML is still being read, so no other theme is ever on
 * screen, and again when the device turns light or dark or another tab changes the choice.
 * The class "dark", which <html> starts with, is for `dark:` styles. It also adds the
 * <meta> that colors the browser bar: one from Next's `viewport` belongs to React, which puts
 * back a second one when a script has changed it.
 */
export const APPLY_SAVED_THEME = `(function(){var p=${JSON.stringify(
  Object.fromEntries(THEMES.map((t) => [t.id, [t.page, t.tone]])),
)},h=document.documentElement,m=document.createElement("meta"),d=matchMedia("${DEVICE_DARK}");function a(){var t,o;try{o=localStorage.getItem("${THEME_KEYS.auto}")=="on";t=localStorage.getItem(o?d.matches?"${THEME_KEYS.dark}":"${THEME_KEYS.light}":"${THEME_KEYS.theme}")}catch(e){return}if(!p[t])t=o&&!d.matches?"${firstOf("light")}":"${THEMES[0].id}";h.dataset.theme=t;h.classList.toggle("dark",p[t][1]=="dark");m.content=p[t][0]}m.name="theme-color";m.content="${THEMES[0].page}";a();document.head.append(m);d.addEventListener("change",a);addEventListener("storage",a)})()`;
