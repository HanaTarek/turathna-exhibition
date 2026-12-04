"use client";
import { useEffect } from "react";
/**
 * Keeps the screen awake (kiosk). The browser releases the lock whenever the
 * tab hides, so it is re-acquired on `visibilitychange`.
 */
export function useWakeLock() {
  useEffect(() => {
    let sentinel = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        if (!navigator.wakeLock || document.hidden) return;
        const s = await navigator.wakeLock.request("screen");
        if (cancelled) void s.release();
        else sentinel = s;
      } catch {
        /* denied / unsupported — ignore */
      }
    };
    const onVisibility = () => {
      if (!document.hidden) void acquire();
    };
    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release();
    };
  }, []);
}
