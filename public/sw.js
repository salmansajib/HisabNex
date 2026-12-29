/**
 * HisabNex service worker. It does one job: show /offline.html when a page can't be
 * loaded because there is no connection.
 *
 * It never stores the app's own pages or data. They hold balances and names, which
 * must not stay on the device after signing out.
 *
 * After changing offline.html, raise the number in CACHE so phones fetch the new one.
 */
const CACHE = "hisabnex-offline-v10";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  // Full page loads only. Everything else goes to the network untouched.
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => (await caches.match(OFFLINE_URL)) ?? Response.error()),
  );
});
