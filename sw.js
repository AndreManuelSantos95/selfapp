// Keeps a copy of the app on the phone so it opens without signal.
const CACHE = "selfapp";
const FILES = ["./", "styles.css", "designs.css", "lang.js", "design.js", "app.js", "groceries.js", "store.js", "goals.js", "reading.js", "weight.js", "medicines.js", "messages.js", "start.js", "config.js", "manifest.webmanifest", "lib/supabase.js",
  "icons/icon-180.png", "icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Newest version when the network answers within 3 seconds, otherwise the saved copy.
self.addEventListener("fetch", (event) => {
  // Fonts never change at the same address: keep them after the first time.
  if (event.request.url.startsWith("https://cdn.jsdelivr.net/npm/@fontsource")) {
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const saved = await cache.match(event.request.url);
      if (saved) return saved;
      const font = await fetch(event.request);
      if (font.ok) cache.put(event.request.url, font.clone());
      return font;
    }));
    return;
  }
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = fetch(event.request.url, { cache: "no-cache" }).then((response) => {
      if (response.ok) cache.put(event.request.url.split("?")[0], response.clone());
      return response;
    });
    const saved = await cache.match(event.request, { ignoreSearch: true });
    if (!saved) return fresh;
    const slow = new Promise((resolve) => setTimeout(resolve, 3000, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
