/*
 * Keeps the exhibition's videos on the device, so each one is downloaded once.
 *  - HLS streams (.m3u8 + .ts pieces): every piece is stored the first time it is played (cache-first), and the page can
 *    ask for a stream to be stored in the background ("warm"): the 720p rendition, which is what a normal player picks.
 *  - Plain .mp4 files: stored whole, and served back with Range support.
 * Renamed file = new cache entry, so rename a video (or its HLS folder) when you replace it.
 */
const CACHE = "turathna-media-v2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("turathna-media-") && key !== CACHE) await caches.delete(key); // older versions
      }
      await self.clients.claim();
    })(),
  ),
);

/** The rendition to keep: the tallest one up to 720p; if every rendition is taller, the smallest. Returns its URI or null. */
function pickVariant(masterText) {
  const lines = masterText.split(/\r?\n/);
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("#EXT-X-STREAM-INF")) continue;
    const res = /RESOLUTION=\d+x(\d+)/.exec(lines[i]);
    const bw = /BANDWIDTH=(\d+)/.exec(lines[i]);
    const uri = lines.slice(i + 1).find((l) => l.trim() && !l.startsWith("#"));
    if (uri) found.push({ uri: uri.trim(), h: res ? Number(res[1]) : 0, bw: bw ? Number(bw[1]) : 0 });
  }
  if (!found.length) return null;
  const fits = found.filter((v) => v.h && v.h <= 720).sort((a, b) => b.h - a.h || b.bw - a.bw);
  return fits.length ? fits[0].uri : found.sort((a, b) => a.bw - b.bw)[0].uri;
}

/** The media pieces listed in a rendition playlist. */
function pieces(playlistText) {
  return playlistText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

async function textOf(cache, url) {
  let res = await cache.match(url);
  if (!res) {
    await cache.add(url);
    res = await cache.match(url);
  }
  return res.text();
}

async function warmHls(cache, path) {
  const master = new URL(path, self.location.origin);
  const uri = pickVariant(await textOf(cache, master.href));
  if (!uri) return;
  const variant = new URL(uri, master);
  for (const piece of pieces(await textOf(cache, variant.href))) {
    const url = new URL(piece, variant).href;
    if (!(await cache.match(url))) await cache.add(url);
  }
}

// the page sends the list of videos to keep; they are fetched one at a time, once
self.addEventListener("message", (e) => {
  if (e.data?.type !== "warm") return;
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const path of e.data.urls) {
        try {
          if (/\.m3u8$/i.test(new URL(path, self.location.origin).pathname)) await warmHls(cache, path);
          else if (!(await cache.match(path))) await cache.add(path);
        } catch {
          /* offline or failed: it is tried again on the next visit */
        }
      }
    })(),
  );
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200) cache.put(req.url, res.clone()).catch(() => {});
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith("/videos/")) return;

  // HLS: playlists and 2-second pieces are whole files → plain cache-first
  if (/\.(m3u8|ts)$/i.test(url.pathname)) {
    if (!req.headers.has("range")) e.respondWith(cacheFirst(req));
    return;
  }

  // .mp4: stored whole, served back with the Range requests a <video> makes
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
