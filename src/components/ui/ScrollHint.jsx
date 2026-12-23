"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";

/**
 * "There is more below" cue for areas whose scrollbar is hidden: a round button that scrolls down.
 * Put it as the LAST child of the scrolling element (or of its full-height wrapper). It hides itself at the end of the
 * content and when nothing needs scrolling.
 * `after` = only start once the reader is this far down, as a share of the visible height (the About sheet).
 */
export function ScrollHint({ className, after = 0 }) {
  const { t } = useLanguage();
  const ref = useRef(null);
  const scroller = useRef(null);
  const [state, setState] = useState({ more: false, start: false });

  useEffect(() => {
    const el = ref.current;
    let box = el.parentElement;
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    // nothing scrolls here (at this screen size): look again after a resize
    let frame = 0;
    const measure = () => {
      frame = 0;
      let target = el.parentElement;
      while (target && !/auto|scroll/.test(getComputedStyle(target).overflowY)) target = target.parentElement;
      scroller.current = target;
      if (!target) return setState({ more: false, start: false });
      // sticky stops short of the scroller's padding: pull the cue down to the real edge
      el.style.bottom = `-${getComputedStyle(target).paddingBottom}`;
      const from = target.clientHeight * after;
      const more = target.scrollHeight - target.clientHeight - target.scrollTop > 24 && target.scrollTop >= from;
      const start = more && target.scrollTop - from < 80;
      setState((s) => (s.more === more && s.start === start ? s : { more, start }));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(measure);
    };
    const watched = box ?? el.parentElement;
    const sizes = new ResizeObserver(queue);
    sizes.observe(watched);
    for (const child of watched.children) sizes.observe(child);
    const content = new MutationObserver(queue);
    content.observe(watched, { childList: true, subtree: true });
    watched.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      content.disconnect();
      watched.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [after]);

  const down = () => {
    const box = scroller.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box?.scrollBy({ top: box.clientHeight * 0.7, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div ref={ref} className={cx("scroll-hint", state.more && "is-more", state.start && "is-start", className)}>
      <button type="button" className="scroll-hint__btn" aria-label={t.scrollMore} tabIndex={state.start ? 0 : -1} onClick={down}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
