// PLACE AT: src/hooks/useIdleReset.js  (EDITED FILE – replace the existing one)
"use client";
import { useEffect, useRef } from "react";
import { TIMING } from "@/config/scene";
import { isKiosk } from "@/lib/kiosk";

/**
 * Idle handling in one place: hides the mouse cursor after a few seconds and, in kiosk mode only, calls
 * `onIdle` once after `idleMs` without any touch / pointer / key (next visitor starts fresh).
 * Listeners are passive and the work is a single 1 s interval — negligible CPU.
 *
 * `isBusy` (optional): a function that returns true while the visitor is clearly still here without touching
 * anything (e.g. watching a video). While it returns true the page is never reset; the idle countdown starts
 * again from the moment it turns false. The cursor still hides as usual.
 */
export function useIdleReset(onIdle, idleMs = TIMING.homeIdleMs, isBusy) {
  const busyRef = useRef(isBusy);
  useEffect(() => {
    busyRef.current = isBusy;
  }, [isBusy]);

  useEffect(() => {
    const root = document.documentElement;
    const kiosk = isKiosk(); // read on mount, while ?kiosk=1 is still in the address
    let last = performance.now();
    let lastBusy = 0;
    let fired = false;
    const bump = () => {
      last = performance.now();
      fired = false;
      root.classList.remove("nocur");
    };
    // scroll / wheel / touchmove too: scrolling a long page is not "nobody touching the screen"
    const events = [
      "pointerdown",
      "pointermove",
      "keydown",
      "touchstart",
      "touchmove",
      "wheel",
      "scroll",
    ];
    events.forEach((e) =>
      document.addEventListener(e, bump, { passive: true, capture: true }),
    ); // capture: scroll does not bubble
    const id = setInterval(() => {
      const now = performance.now();
      // a live camera try-on also counts: it closes itself after a while (TryOn.jsx)
      if (busyRef.current?.() || document.querySelector("[data-tryon]")) {
        lastBusy = now;
        fired = false;
      }
      if (now - last > TIMING.cursorHideMs) root.classList.add("nocur");
      if (kiosk && now - Math.max(last, lastBusy) > idleMs && !fired) {
        fired = true;
        onIdle();
      }
    }, 1000);
    return () => {
      events.forEach((e) =>
        document.removeEventListener(e, bump, { capture: true }),
      );
      clearInterval(id);
      root.classList.remove("nocur");
    };
  }, [onIdle, idleMs]);
}
