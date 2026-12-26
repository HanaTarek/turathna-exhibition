"use client";
import { useEffect, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { formatTime, seekBy, seekTo, SKIP_SECONDS } from "@/lib/videoSeek";
import { toggleFullscreen, useAutoHide } from "@/lib/videoChrome";
import { VolumeControl } from "./VolumeControl";

const KEY_STEP = 5; // arrow keys on the timeline
const KEYS = { ArrowLeft: -KEY_STEP, ArrowDown: -KEY_STEP, ArrowRight: KEY_STEP, ArrowUp: KEY_STEP };

const Skip = ({ back }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {/* one circular arrow, mirrored for "forward"; the number is never mirrored */}
    <path transform={back ? undefined : "matrix(-1 0 0 1 24 0)"} d="M5.6 7.5A8 8 0 1 1 4 12.5M5 3.5v4.3h4.3" />
    <text x="12" y="15.6">{SKIP_SECONDS}</text>
  </svg>
);

/**
 * YouTube-style bottom bar for one <video>: timeline, play, skips, volume, time, full screen. It hides itself while playing.
 * No React state for playback: the time, the fill and the thumb are written straight to the elements, so playback causes no re-render.
 * Dragging only previews the time; the video seeks once, on release (one request on a stream instead of dozens).
 */
export function VideoControls({ videoRef, playing, onToggle }) {
  const { t } = useLanguage();
  const r = t.craft;
  const range = useRef(null);
  const now = useRef(null);
  const total = useRef(null);
  const tip = useRef(null);
  const scrubbing = useRef(false);
  useAutoHide(range);

  // the time under the mouse, shown above the timeline
  const preview = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    tip.current.textContent = formatTime(at * Number(e.currentTarget.max));
    tip.current.style.left = `clamp(24px, ${at * 100}%, calc(100% - 24px))`;
  };
  /** Draws the timeline at `time` seconds. */
  const paint = (time) => {
    const el = range.current;
    const duration = Number(el.max);
    el.value = time;
    el.style.setProperty("--played", `${duration ? (time / duration) * 100 : 0}%`);
    const text = formatTime(time);
    if (now.current.textContent !== text) {
      now.current.textContent = text;
      el.setAttribute("aria-valuetext", `${text} / ${total.current.textContent}`);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    const el = range.current;
    if (!video || !el) return;

    const onTime = () => {
      if (!scrubbing.current) paint(video.currentTime);
    };
    const onDuration = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      el.max = duration;
      total.current.textContent = formatTime(duration);
      onTime();
    };
    const onBuffer = () => {
      const { buffered, currentTime, duration } = video;
      for (let i = 0; i < buffered.length; i++) {
        if (buffered.start(i) <= currentTime && currentTime <= buffered.end(i)) {
          el.style.setProperty("--buffered", `${(buffered.end(i) / duration) * 100}%`);
          return;
        }
      }
    };
    const events = [["timeupdate", onTime], ["seeked", onTime], ["durationchange", onDuration], ["progress", onBuffer]];
    events.forEach(([name, fn]) => video.addEventListener(name, fn));
    onDuration(); // the controls appear after playback has started: draw the current position at once
    onBuffer();
    return () => events.forEach(([name, fn]) => video.removeEventListener(name, fn));
  }, [videoRef]);

  const commit = () => {
    if (!scrubbing.current) return;
    scrubbing.current = false;
    seekTo(videoRef.current, Number(range.current.value));
  };

  const onKeyDown = (e) => {
    const delta = KEYS[e.key];
    if (!delta) return;
    e.preventDefault();
    seekBy(videoRef.current, delta);
    paint(videoRef.current.currentTime);
  };

  return (
    // a timeline always runs left → right, also in Arabic. Touches and arrow keys stay here: they must not swipe the carousel.
    <div
      className="vc"
      dir="ltr"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => (e.key.startsWith("Arrow") ? e.stopPropagation() : undefined)}
    >
      <div className="vc__bar">
      <span ref={tip} className="vc__tip" aria-hidden="true" />
      <input
        ref={range}
        className="vc__range"
        type="range"
        min="0"
        max="0"
        step="0.1"
        defaultValue="0"
        aria-label={r.seek}
        onInput={(e) => {
          scrubbing.current = true;
          paint(Number(e.currentTarget.value));
        }}
        onPointerMove={preview}
        onPointerUp={commit}
        onTouchEnd={commit}
        onKeyUp={commit}
        onBlur={commit}
        onPointerCancel={() => (scrubbing.current = false)}
        onKeyDown={onKeyDown}
      />
      </div>
      <div className="vc__row">
        <button type="button" className="vc__btn" onClick={onToggle} aria-label={playing ? r.pause : r.play} title={playing ? r.pause : r.play}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className="vc__solid" d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
          </svg>
        </button>
        <button type="button" className="vc__btn vc__skip" onClick={() => seekBy(videoRef.current, -SKIP_SECONDS)} aria-label={r.back10}>
          <Skip back />
        </button>
        <button type="button" className="vc__btn vc__skip" onClick={() => seekBy(videoRef.current, SKIP_SECONDS)} aria-label={r.forward10}>
          <Skip />
        </button>
        <VolumeControl videoRef={videoRef} />
        <span className="vc__time">
          <span ref={now}>0:00</span> / <span ref={total}>0:00</span>
        </span>
        <button type="button" className="vc__btn vc__full" onClick={(e) => toggleFullscreen(e.currentTarget.closest(".rg-player"))} aria-label={r.tryOn.full} title={r.tryOn.full}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
