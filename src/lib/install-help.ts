/** What to tell someone whose browser won't open an install dialog for us. */
export type InstallHelp = { intro: string; steps: string[]; note?: string };

const ALREADY_INSTALLED = "Already installed? Open HisabNex from your apps instead.";

const HELP = {
  /** The browser inside Facebook, Messenger, Instagram and the like. It can't install anything. */
  "in-app": {
    intro: "You’re in another app’s own browser, which can’t install apps.",
    steps: [
      "Open the menu, usually three dots in a corner.",
      "Choose “Open in browser”, “Open in Chrome” or “Open in Safari”.",
      "Sign in there and tap Install HisabNex in Settings again.",
    ],
  },
  ios: {
    intro: "iPhones and iPads only let you add apps yourself. It takes a few taps.",
    steps: [
      "Tap the Share button. If you don’t see it, open the ••• menu first.",
      "Scroll down and choose “Add to Home Screen”.",
      "Leave “Open as Web App” on if you see it, then tap Add.",
    ],
  },
  "mac-safari": {
    intro: "Safari only lets you add apps yourself. It takes two clicks.",
    steps: ["In the menu bar at the top of the screen, open File.", "Choose “Add to Dock”, then click Add."],
    note: "No “Add to Dock”? It needs macOS Sonoma or later. Chrome and Edge can install HisabNex too.",
  },
  android: {
    intro: "Your browser didn’t offer to install it for you, but its menu can.",
    steps: ["Open your browser’s menu, usually three dots.", "Choose “Install app” or “Add to Home screen”."],
    note: ALREADY_INSTALLED,
  },
  "firefox-desktop": {
    intro: "Firefox can’t install HisabNex on a computer, but other browsers can.",
    steps: ["Open HisabNex in Chrome or Edge.", "Sign in and click Install HisabNex in Settings again."],
  },
  desktop: {
    intro: "Your browser didn’t offer to install it for you, but you can do it yourself.",
    steps: [
      "Look for an install icon at the right end of the address bar and click it.",
      "No icon? Open the browser’s menu and look for “Install”. In Chrome it’s under “Cast, save and share”, in Edge under “Apps”.",
    ],
    note: ALREADY_INSTALLED,
  },
} satisfies Record<string, InstallHelp>;

export type InstallPlace = keyof typeof HELP;

/** Which steps fit this browser. `touchPoints` is `navigator.maxTouchPoints`. */
export function installPlace(userAgent: string, touchPoints: number): InstallPlace {
  // iPads say they are Macs, but no Mac has a touch screen.
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  // Real iPhone browsers all say Safari, and Android marks its built-in web view with "wv".
  if (/FBAN|FBAV|Instagram|; wv\)/.test(userAgent) || (ios && !/Safari\//.test(userAgent))) return "in-app";
  if (ios) return "ios";
  if (/Android/.test(userAgent)) return "android";
  if (/Firefox\//.test(userAgent)) return "firefox-desktop";
  // Chrome and Edge say Safari too, but only Safari has "Version/".
  if (/Macintosh.*Version\/.*Safari\//.test(userAgent)) return "mac-safari";
  return "desktop";
}

export const installHelp = (place: InstallPlace): InstallHelp => HELP[place];
