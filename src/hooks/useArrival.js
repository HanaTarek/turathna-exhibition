import { useCallback } from "react";

/**
 * Ref for the real page's <main>. If the page replaces its loading screen, it is marked for as long as it stays on
 * screen, so its entrance animations stay off. (The <html data-hl> flag is removed after 1.5 s; CSS that depended on
 * it restarted every animation at that moment, and the page blinked.)
 */
export function useArrival() {
  return useCallback((el) => {
    if (el && "hl" in document.documentElement.dataset) el.dataset.arrived = "";
  }, []);
}
