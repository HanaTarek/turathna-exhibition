"use client";
import { useEffect } from "react";

/**
 * On large screens (the exhibition kiosk), asks the service worker (public/sw.js) to keep these videos on the
 * device: each one is downloaded once, in the background, and every later play comes from local storage.
 * Only same-site paths ("/videos/…") are kept. Phones and Data Saver are left alone.
 */
export function useWarmMedia(urls) {
  const key = urls.filter((u) => typeof u === "string" && u.startsWith("/")).join("|");
  useEffect(() => {
    if (!key || !("serviceWorker" in navigator)) return;
    if (window.innerWidth < 1200 || navigator.connection?.saveData) return;
    let cancelled = false;
    const id = setTimeout(async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        if (!cancelled) (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: "warm", urls: key.split("|") });
      } catch {
        /* no service worker: the videos simply stream as before */
      }
    }, 8000); // well after the first paint, so the background download never competes with the page
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [key]);
}
