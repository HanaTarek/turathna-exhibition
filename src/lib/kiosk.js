/**
 * Kiosk mode is opt-in, so visitors on their own phone or laptop are never reset.
 * On the exhibition screen, open the site once with ?kiosk=1 (best: use that as the browser's start URL).
 * It is remembered on that device; ?kiosk=0 turns it off. Client only: call from effects, not during render.
 */
const KEY = "turathna-kiosk";
let cached = null;

export function isKiosk() {
  if (cached !== null) return cached;
  const param = new URLSearchParams(window.location.search).get("kiosk");
  const asked = param === "1" ? true : param === "0" ? false : null;
  try {
    if (asked !== null) window.localStorage.setItem(KEY, asked ? "1" : "0");
    cached = asked ?? window.localStorage.getItem(KEY) === "1";
  } catch {
    cached = asked ?? false; // storage blocked: the URL still works for this visit
  }
  return cached;
}
