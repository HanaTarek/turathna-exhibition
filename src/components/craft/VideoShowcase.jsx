// PLACE AT: src/components/craft/VideoShowcase.jsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { dirOf } from "@/i18n/translations";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { VideoPlayer } from "./VideoPlayer";

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
const mod = (a, n) => ((a % n) + n) % n;

/** the ring always has at least this many slides (clips are repeated when there are fewer), so a slide that
 *  wraps around the ring does it far off screen and never pops in view */
const MIN_SLOTS = 6;
const DRAG_START = 8; // px before a touch counts as a drag
const COMMIT_PX = 40; // drag distance that changes slide
const FLICK = 0.45; // px/ms: a fast flick changes slide even if short
const WHEEL_LOCK_MS = 420;

/**
 * Circular video carousel. Every slide stays mounted for good; each one is only moved with a CSS transform:
 * --o is its logical position (0 = middle, ±1 = neighbours, ±2 and further = hidden, waiting).
 * Dragging moves --drag on the track directly (no React render per pointer move).
 * "Next" is the logical +1; in RTL it sits on the left (--dir = -1).
 */
export function VideoShowcase({ videos, label }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const reduced = useReducedMotion();
  const rtl = dirOf(lang) === "rtl";
  const n = videos.length;
  const loop = n > 1;

  const items = useMemo(() => {
    const copies = loop ? Math.ceil(MIN_SLOTS / n) : 1;
    const out = [];
    for (let c = 0; c < copies; c++)
      videos.forEach((v) => out.push({ v, key: `${c}-${v.id}` }));
    return out;
  }, [videos, loop, n]);
  const m = items.length;
  const half = Math.floor(m / 2);

  const [pos, setPos] = useState(0);
  const clip = n ? mod(pos, n) : 0;

  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const dragRef = useRef(null);
  const swiped = useRef(false);

  const step = useCallback((delta) => {
    buzz(10);
    setPos((p) => p + delta);
  }, []);

  // dots: the shortest way round the ring
  const goTo = useCallback(
    (i) => {
      buzz(10);
      setPos((p) => {
        let diff = mod(i - mod(p, n), n);
        if (diff > n / 2) diff -= n;
        return p + diff;
      });
    },
    [n],
  );

  // trackpad (two-finger sideways) or Shift + mouse wheel: one slide per gesture. Plain vertical scroll is untouched.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !loop) return;
    let acc = 0;
    let lock = 0;
    let reset = 0;
    const onWheel = (e) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!horizontal) return;
      e.preventDefault();
      const now = performance.now();
      if (now < lock) return;
      acc += e.deltaX || e.deltaY;
      clearTimeout(reset);
      reset = setTimeout(() => (acc = 0), 120);
      if (Math.abs(acc) >= 40) {
        step((acc > 0 ? 1 : -1) * (rtl ? -1 : 1));
        acc = 0;
        lock = now + WHEEL_LOCK_MS;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(reset);
    };
  }, [loop, rtl, step]);

  if (!n) return null;

  // --- touch / mouse drag: the slides follow the finger, release decides ---
  const onPointerDown = (e) => {
    if (!loop) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    swiped.current = false;
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      dx: 0,
      limit: 0,
      live: false,
    };
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.live) {
      if (Math.abs(dx) < DRAG_START && Math.abs(dy) < DRAG_START) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragRef.current = null; // a vertical gesture: leave it to the page scroll
        return;
      }
      d.live = true;
      d.limit = (sectionRef.current?.clientWidth || 600) * 0.5; // read once per drag, not on every move
      swiped.current = true; // the click that may follow must not play / pause a video
      trackRef.current?.classList.add("is-dragging");
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    const limit = d.limit;
    d.dx = Math.max(-limit, Math.min(limit, dx));
    trackRef.current?.style.setProperty("--drag", `${d.dx}px`);
  };

  const finishDrag = (cancelled) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.live) return;
    const track = trackRef.current;
    track?.classList.remove("is-dragging");
    track?.style.setProperty("--drag", "0px");
    if (cancelled) return;
    const speed = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    if (Math.abs(d.dx) > COMMIT_PX || speed > FLICK) {
      // LTR: drag left = next. RTL: next sits on the left, so drag right = next.
      step((d.dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
    }
  };

  const onKeyDown = (e) => {
    if (!loop) return;
    if (e.key === "ArrowRight") step(rtl ? -1 : 1);
    else if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
  };

  return (
    <section
      ref={sectionRef}
      className={cx("rg-show", reduced && "is-reduced")}
      style={{ "--dir": rtl ? -1 : 1 }}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <ul
        ref={trackRef}
        className="rg-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => finishDrag(false)}
        onPointerCancel={() => finishDrag(true)}
        onClickCapture={(e) => {
          if (swiped.current) {
            e.stopPropagation();
            e.preventDefault();
            swiped.current = false;
          }
        }}
      >
        {items.map(({ v, key }, i) => {
          const o = mod(i - pos + half, m) - half; // logical position in the ring
          const far = Math.abs(o) > 1;
          const title = pick(v.title, lang);
          return (
            <li
              key={key}
              className={cx(
                "rg-slide",
                o === 0 && "is-active",
                Math.abs(o) === 1 && "is-near",
                far && "is-far",
              )}
              style={{ "--o": o }}
              aria-roledescription="slide"
              aria-label={fill(r.slideCount, { n: (i % n) + 1, total: n })}
              aria-hidden={far ? "true" : undefined}
            >
              <VideoPlayer
                src={v.src}
                fallbackSrc={v.fallback}
                poster={v.poster}
                art={v.art}
                label={title}
                active={o === 0}
                posterEager={o === 0}
                onActivate={() => step(o)}
                onEnded={() => o === 0 && step(1)}
              >
                <div className="rg-cap">
                  <span className="rg-cap__kind">
                    {v.kind === "report" ? r.kindReport : r.kindStartup}
                  </span>
                  <strong className="rg-cap__title">{title}</strong>
                  <span className="rg-cap__msg">{pick(v.message, lang)}</span>
                </div>
              </VideoPlayer>
            </li>
          );
        })}
      </ul>

      {loop && (
        <>
          <button
            type="button"
            className="rg-arrow rg-arrow--prev"
            onClick={() => step(-1)}
            aria-label={r.prev}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            className="rg-arrow rg-arrow--next"
            onClick={() => step(1)}
            aria-label={r.next}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>

          <div className="rg-dots" role="group">
            {videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={cx("rg-dot", i === clip && "is-on")}
                onClick={() => goTo(i)}
                aria-label={fill(r.slideGo, { n: i + 1 })}
                aria-current={i === clip ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
