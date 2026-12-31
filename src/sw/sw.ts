/**
 * HisabNex service worker. `scripts/build-sw.mjs` turns it into `public/sw.js` in every build.
 *
 * It stores the app's own code, fonts and two pages that are the same for everyone:
 * - /offline: the app itself, which reads the user's figures from this device (src/app/offline);
 * - /offline.html: a plain "You're offline", for a device that keeps no figures.
 * It never stores a page or a reply that holds someone's data. That is only in IndexedDB
 * (src/lib/offline), where signing out erases it.
 *
 * A new version waits until every window of the app is closed, so an open page never loses
 * the code it still has to load.
 */
import { Serwist, type PrecacheEntry } from "serwist";

import { readCopy } from "@/lib/offline/db";

declare const self: { __SW_MANIFEST: (PrecacheEntry | string)[]; location: Location };

/** With something to show from this device, a slow connection gets this long. */
const PATIENCE_MS = 5_000;
const APP_PAGE = /^\/(dashboard|ledger|expenses|settings|offline)?(\/|$)/;

const serwist: Serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    // Vercel can add ?dpl=<deployment> to the address of every script and style.
    ignoreURLParametersMatching: [/^dpl$/],
  },
  clientsClaim: true,
  runtimeCaching: [
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
      handler: async ({ request, url }): Promise<Response> => {
        const useApp = APP_PAGE.test(url.pathname) && (await readCopy().catch(() => null)) !== null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          const page = fetch(request);
          if (!useApp) return await page;
          const tooSlow = new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error("The connection is too slow")), PATIENCE_MS);
          });
          return await Promise.race([page, tooSlow]);
        } catch {
          return (await serwist.matchPrecache(useApp ? "/offline" : "/offline.html")) ?? Response.error();
        } finally {
          clearTimeout(timer);
        }
      },
    },
  ],
});

serwist.addEventListeners();
