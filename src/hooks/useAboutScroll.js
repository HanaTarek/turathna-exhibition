"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

/** Still on the hall when scrolled less than this many px. */
const ON_HALL = 24;
/** The visitor counts as "reading" a fifth of a screen past the seam, i.e. once the lotus has left the top (the back pill shows). */
const READING_PAST = 0.2;
/** A swipe up on the hall must travel this far, and be clearly vertical, to open the sections. */
const SWIPE_MIN = 80;

/**
 * The scroll behaviour of the layer under the hall.
 *
 *   scroller / sheet  refs for the scrolling element and for the first thing under the hall
 *   reading           true once the visitor is well into the sections (the back pill shows)
 *   openAbout()       scrolls down to the sections         backToHall()  scrolls back up
 *
 * While the visitor is on the hall itself, a mouse wheel, a swipe up or the ↓ key also open the sections (the hall is
 * not scrollable, so these gestures would otherwise do nothing). `--about-p` (0 = hall … 1 = sections) on the scroller
 * drives the cream veil that fades the hall out. Every scroll counts as activity, so the idle timer leaves a reader alone.
 */
export function useAboutScroll({ onActivity, onOpen }) {
  const scroller = useRef(null);
  const sheet = useRef(null);
  const reduced = useReducedMotion();
  const [reading, setReading] = useState(false);

  const scrollTo = useCallback(
    (top) => scroller.current?.scrollTo({ top, behavior: reduced ? "auto" : "smooth" }),
    [reduced],
  );
  const openAbout = useCallback(() => {
    onOpen?.();
    scrollTo(sheet.current?.offsetTop ?? window.innerHeight);
  }, [onOpen, scrollTo]);
  const backToHall = useCallback(() => scrollTo(0), [scrollTo]);

  // progress + reading state
  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const range = Math.max(1, sheet.current?.offsetTop ?? el.clientHeight);
      el.style.setProperty("--about-p", Math.min(1, el.scrollTop / range).toFixed(3));
      setReading(el.scrollTop > (sheet.current?.offsetTop ?? 0) + el.clientHeight * READING_PAST);
      onActivity?.();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [onActivity]);

  // gestures that start on the hall
  useEffect(() => {
    const onHall = () => (scroller.current?.scrollTop ?? 1) < ON_HALL;
    const onWheel = (e) => {
      if (onHall() && e.deltaY > 20) openAbout();
    };
    const onKey = (e) => {
      if (onHall() && (e.key === "ArrowDown" || e.key === "PageDown") && !e.target.closest?.("input, textarea, select")) {
        e.preventDefault();
        openAbout();
      }
    };
    let start = null;
    const onDown = (e) => {
      start = onHall() && !e.target.closest?.(".about__sheet, .dock, .lang-toggle, .info-card") ? { x: e.clientX, y: e.clientY } : null;
    };
    const onMove = (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (dy < -SWIPE_MIN && Math.abs(dy) > Math.abs(dx) * 1.6) {
        start = null;
        openAbout();
      }
    };
    const stop = () => {
      start = null;
    };
    document.addEventListener("wheel", onWheel, { passive: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
    return () => {
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
    };
  }, [openAbout]);

  return { scroller, sheet, reading, openAbout, backToHall };
}
