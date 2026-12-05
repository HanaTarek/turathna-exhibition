const CACHE = "turathna-media-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// the page sends the list of videos to keep; they are fetched one at a time, in full, once
self.addEventListener("message", (e) => {
  if (e.data?.type !== "warm") return;
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const url of e.data.urls) {
        try {
          if (!(await cache.match(url))) await cache.add(url);
        } catch {
          /* offline or failed: it is tried again on the next visit */
        }
      }
    })(),
  );
});

// videos already stored are served from storage, including the Range requests a <video> makes
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith("/videos/")) return;
  e.respondWith(
    (async () => {
      const hit = await (await caches.open(CACHE)).match(url.pathname);
      if (!hit) return fetch(req);
      const range = req.headers.get("range");
      if (!range) return hit;
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      if (!m) return hit;
      const blob = await hit.blob();
      const size = blob.size;
      let start = m[1] ? Number(m[1]) : 0;
      let end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, size - Number(m[2]));
        end = size - 1;
      }
      return new Response(blob.slice(start, end + 1), {
        status: 206,
        headers: {
          "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": String(end - start + 1),
          "Accept-Ranges": "bytes",
        },
      });
    })(),
  );
});
