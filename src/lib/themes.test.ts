import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { APPLY_SAVED_THEME, readThemeChoice, THEMES, themeOf } from "./themes";

type Saved = Record<string, string>;
const read = (saved: Saved) => readThemeChoice((key) => saved[key] ?? null);

/** Runs the script from the start of <body> on a stand-in page. */
function page(saved: Saved, deviceDark: boolean) {
  const classes = new Set(["dark"]);
  const html = {
    dataset: {} as { theme?: string },
    classList: { toggle: (name: string, on: boolean) => void (on ? classes.add(name) : classes.delete(name)) },
  };
  const device = { matches: deviceDark, change: () => {}, addEventListener: (_: string, run: () => void) => void (device.change = run) };
  const meta = { content: "" };
  new Function("document", "localStorage", "matchMedia", "addEventListener", APPLY_SAVED_THEME)(
    { documentElement: html, createElement: () => meta, head: { append: () => {} } },
    { getItem: (key: string) => saved[key] ?? null },
    () => device,
    () => {},
  );
  const now = () => ({ theme: html.dataset.theme, dark: classes.has("dark"), bar: meta.content });
  return { now, turn: (dark: boolean) => ((device.matches = dark), device.change()) };
}

describe("the theme choice", () => {
  it("starts on Nightfall, in dark", () => {
    expect(read({})).toEqual({ mode: "dark", light: "clear-sky", dark: "nightfall" });
  });

  it("keeps a theme saved before there were favorites", () => {
    expect(read({ theme: "porcelain" })).toEqual({ mode: "light", light: "porcelain", dark: "nightfall" });
    expect(read({ theme: "velvet" })).toEqual({ mode: "dark", light: "clear-sky", dark: "velvet" });
  });

  it("remembers the other tone's favorite", () => {
    expect(read({ theme: "velvet", "theme-light": "nectar", "theme-dark": "velvet" }).light).toBe("nectar");
  });

  it("ignores favorites that no longer exist or have the wrong tone", () => {
    const choice = read({ theme: "gone", "theme-auto": "on", "theme-light": "velvet", "theme-dark": "gone" });
    expect(choice).toEqual({ mode: "auto", light: "clear-sky", dark: "nightfall" });
  });

  it("follows the device only in Auto", () => {
    const favorites = { light: "nectar", dark: "velvet" } as const;
    expect(themeOf({ mode: "auto", ...favorites }, true)).toBe("velvet");
    expect(themeOf({ mode: "auto", ...favorites }, false)).toBe("nectar");
    expect(themeOf({ mode: "light", ...favorites }, true)).toBe("nectar");
  });
});

describe("the script that applies the theme before the first paint", () => {
  it("shows Nightfall when nothing is saved or the saved theme is gone", () => {
    for (const saved of [{}, { theme: "gone" }]) {
      expect(page(saved as Saved, false).now()).toEqual({ theme: "nightfall", dark: true, bar: "#07090b" });
    }
  });

  it("shows the saved theme whatever the device is on", () => {
    const { now, turn } = page({ theme: "nectar" }, true);
    turn(false);
    turn(true);
    expect(now()).toEqual({ theme: "nectar", dark: false, bar: "#fee9dd" });
  });

  it("changes with the device in Auto", () => {
    const { now, turn } = page({ theme: "velvet", "theme-auto": "on", "theme-light": "nectar", "theme-dark": "velvet" }, true);
    expect(now()).toMatchObject({ theme: "velvet", dark: true });
    turn(false);
    expect(now()).toEqual({ theme: "nectar", dark: false, bar: "#fee9dd" });
  });

  it("agrees with the picker in Auto when a favorite is gone", () => {
    const saved = { theme: "gone", "theme-auto": "on", "theme-light": "gone", "theme-dark": "gone" };
    for (const deviceDark of [true, false]) {
      expect(page(saved, deviceDark).now().theme).toBe(themeOf(read(saved), deviceDark));
    }
  });
});

it("gives every theme its colors in the app and on the offline page", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const offline = readFileSync("public/offline.html", "utf8");
  // The first theme is the base in both, so it has no block of its own.
  for (const { id } of THEMES.slice(1)) {
    expect(css, id).toContain(`[data-theme="${id}"]`);
    expect(offline, id).toContain(`[data-theme="${id}"]`);
  }
});
