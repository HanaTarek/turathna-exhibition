"use client";
import { useEffect, useState } from "react";
/**
 * Resolves `true` once every CRITICAL image is decoded and web-fonts are ready
 * (fonts are waited for at most `maxWaitMs`). A failing image never blocks.
 * The DEFERRED images (hall photo, furniture…) are only needed after the first touch, so they
 * are fetched quietly afterwards, when the browser is idle, instead of delaying the first paint.
 */
export function usePreloadAssets(critical, deferred, maxWaitMs) {
  const [ready, setReady] = useState(false);
  const criticalKey = critical.join("|");
  const deferredKey = deferred.join("|");
  useEffect(() => {
    let cancelled = false;
    const load = (src) => {
      const img = new Image();
      img.src = src;
      return img.decode().catch(() => undefined);
    };
    const fonts = Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, maxWaitMs)),
    ]);
    Promise.all([...criticalKey.split("|").map(load), fonts]).then(() => {
      if (cancelled) return;
      setReady(true);
      const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
      idle(() => {
        if (!cancelled) deferredKey.split("|").forEach(load);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [criticalKey, deferredKey, maxWaitMs]);
  return ready;
}
