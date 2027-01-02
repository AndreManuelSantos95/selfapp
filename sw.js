// Keeps a copy of the app on the phone so it opens without signal.
const CACHE = "selfapp";
const FILES = ["./", "styles.css", "designs.css", "lang.js", "design.js", "app.js", "groceries.js", "store.js", "goals.js", "reading.js", "weight.js", "medicines.js", "messages.js", "notifications.js", "start.js", "config.js", "manifest.webmanifest", "lib/supabase.js",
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

// A notification from the "notify" function. Tapping it opens the page it is about.
self.addEventListener("push", (event) => {
  const { title, body, tag, page } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon: "icons/icon-192.png", data: page }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open) return self.clients.openWindow(`./#${event.notification.data}`);
    await open.focus();
    open.postMessage({ page: event.notification.data });
  })());
});
