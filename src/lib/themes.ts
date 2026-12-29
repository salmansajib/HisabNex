/**
 * The color themes people can choose from. The colors themselves are in `globals.css`,
 * under `[data-theme="<id>"]`; the offline page has its own copy.
 *
 * The first is the default, also for anyone whose saved theme no longer exists.
 * `page` colors the phone's browser bar, so it is the color at the top of the screen.
 * The names are times of day and skies, never colors. The ids are saved on people's
 * devices, so renaming one would lose their choice.
 */
export const THEMES = [
  { id: "nightfall", name: "Nightfall", tone: "dark", page: "#07090b" },
  { id: "golden-hour", name: "Golden Hour", tone: "dark", page: "#0b0806" },
  { id: "blue-hour", name: "Blue Hour", tone: "dark", page: "#0d1a42" },
  { id: "starlight", name: "Starlight", tone: "dark", page: "#0d0d0f" },
  { id: "first-light", name: "First Light", tone: "light", page: "#ffb81f" },
  { id: "clear-sky", name: "Clear Sky", tone: "light", page: "#0f4fe0" },
  { id: "silver-lining", name: "Silver Lining", tone: "light", page: "#cbd1d7" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

/** Where the choice is saved, in localStorage. `offline.html` reads it too. */
export const THEME_KEY = "theme";

export const findTheme = (id: string | null | undefined) => THEMES.find((t) => t.id === id) ?? THEMES[0];

/**
 * Applies the saved theme while the HTML is still being read, so no other theme is ever on
 * screen. The class "dark", which <html> starts with, is for `dark:` styles. It also adds the
 * <meta> that colors the browser bar: one from Next's `viewport` belongs to React, which puts
 * back a second one when a script has changed it.
 */
export const APPLY_SAVED_THEME = `(function(){var p=${JSON.stringify(
  Object.fromEntries(THEMES.map((t) => [t.id, [t.page, t.tone]])),
)},h=document.documentElement,t,m=document.createElement("meta");try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(p[t]){h.dataset.theme=t;h.classList.toggle("dark",p[t][1]=="dark")}m.name="theme-color";m.content=p[t]?p[t][0]:"${THEMES[0].page}";document.head.append(m)})()`;
