const CACHE = "railgate-offline-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add("/offline.html")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("railgate-offline-") && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

// Network-only for all gate data and signed-in pages. Never show an old status as current.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match("/offline.html")) || new Response("RailGate is offline. Gate status is unavailable. Follow the physical signals at the crossing.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }));
});
