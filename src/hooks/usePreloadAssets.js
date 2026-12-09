"use client";
import { useEffect, useState } from "react";

/**
 * Loads and decodes every image the splash needs (the hall loads later, behind the splash), and waits for web-fonts, while <Loader/> is showing.
 * Returns `{ ready, progress }` (progress: 0 → 1). A failing image never blocks, and on a very slow or stuck
 * connection the page opens anyway after `maxWaitMs`. Fonts are waited for at most `fontWaitMs`.
 */
export function usePreloadAssets(assets, fontWaitMs, maxWaitMs) {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const key = assets.join("|");

  useEffect(() => {
    let cancelled = false;
    let done = 0;
    const list = key.split("|");
    const load = (src) => {
      const img = new Image();
      img.src = src;
      return img
        .decode()
        .catch(() => undefined)
        .then(() => {
          done += 1;
          if (!cancelled) setProgress(done / list.length);
        });
    };
    const fonts = Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, fontWaitMs)),
    ]);
    const finish = () => {
      if (!cancelled) setReady(true);
    };
    const limit = setTimeout(finish, maxWaitMs);
    Promise.all([...list.map(load), fonts]).then(finish);
    return () => {
      cancelled = true;
      clearTimeout(limit);
    };
  }, [key, fontWaitMs, maxWaitMs]);

  return { ready, progress };
}
