/* asif.to service worker.
 *
 * Deliberately small: it exists so the site is installable and shows a friendly
 * page instead of the browser's error when a page is opened offline. It only
 * handles top-level page navigations (network first, offline page on failure)
 * plus the offline page's icon, and never caches pages, API responses or user data, so nothing personal is
 * stored and fresh content and response headers (COEP/COOP on the playground)
 * are passed through untouched.
 *
 * Bump CACHE_VERSION when offline.html or its icons change.
 */
const CACHE_VERSION = "v1";
const OFFLINE_CACHE = `asif-offline-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith("asif-offline-") && key !== OFFLINE_CACHE).map((key) => caches.delete(key)),
      );
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // The offline page's own assets (its icon): network first, cached copy when offline.
  if (request.mode !== "navigate") {
    if (!PRECACHE.includes(url.pathname)) return;
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(url.pathname)) || Response.error()),
    );
    return;
  }

  event.respondWith(
    (async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(request);
      } catch {
        const cache = await caches.open(OFFLINE_CACHE);
        return (await cache.match(OFFLINE_URL)) || Response.error();
      }
    })(),
  );
});
