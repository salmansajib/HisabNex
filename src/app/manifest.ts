import type { MetadataRoute } from "next";

const SHORTCUT_ICONS = [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }];

/**
 * Lets Android and iPhone add HisabNex to the home screen and open it full screen.
 * iPhone takes its icon from `apple-icon.png`. The "maskable" icon is full-bleed,
 * because Android crops it to the phone's own icon shape.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HisabNex",
    short_name: "HisabNex",
    description: "Credit ledger and expense tracker",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    // Long-press the home screen icon. `?add=` is read by OpenQuickAddFromUrl.
    shortcuts: [
      { name: "Add expense", url: "/dashboard?add=expense", icons: SHORTCUT_ICONS },
      { name: "Bought on credit", url: "/dashboard?add=credit", icons: SHORTCUT_ICONS },
      { name: "Gave money", url: "/dashboard?add=gave", icons: SHORTCUT_ICONS },
      { name: "Got money", url: "/dashboard?add=got", icons: SHORTCUT_ICONS },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
