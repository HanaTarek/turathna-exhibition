// PLACE AT: src/components/craft/VideoPlayer.jsx  (NEW FILE)
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { WovenArt } from "./WovenArt";

const PLAY_EVENT = "craft:videoplay";

/**
 * One clip with a poster, a big play button, a thin progress line and a mute switch.
 * - Only one clip plays at a time on the page: starting one pauses the others (PLAY_EVENT).
 * - `active={false}` pauses it (the slideshow uses this when you swipe to another slide).
 * - A missing / broken file never throws: the stage shows a short "not available" message instead.
 * - Nothing is downloaded until the first tap (`preload="none"`), so the page stays light on a kiosk.
 * `children` is an overlay drawn over the poster (the caption); it never blocks touches.
 */
export function VideoPlayer({ src, poster, art = 0, label, active = true, onActivate, onEnded, className, children }) {
  const { t } = useLanguage();
  const r = t.craft;
  const ref = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | playing | paused | error
  const [started, setStarted] = useState(false); // true from the first frame until the clip ends
  const [muted, setMuted] = useState(false);
  const barRef = useRef(null);
  // one clip at a time
  useEffect(() => {
    const onOtherPlays = (e) => {
      if (e.detail !== ref.current) ref.current?.pause();
    };
    window.addEventListener(PLAY_EVENT, onOtherPlays);
    return () => window.removeEventListener(PLAY_EVENT, onOtherPlays);
  }, []);

  // swiped away → stop (the `pause` event below updates the state)
  useEffect(() => {
    if (!active) ref.current?.pause();
  }, [active]);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!src || !v) {
      setStatus("error");
      return;
    }
    if (v.paused) {
      v.play()?.catch((err) => {
        if (err?.name === "AbortError") return; // we paused it ourselves while it was starting
        setStatus("error");
      });
    } else {
      v.pause();
    }
  }, [src]);

  const handleStage = () => {
    if (!active && onActivate) onActivate();
    else toggle();
  };

  const playing = status === "playing";
  return (
    <div
      className={cx(
        "rg-player",
        playing && "is-playing",
        started && "is-started",
        status === "error" && "is-error",
        className,
      )}
    >
      {src && (
        <video
          ref={ref}
          src={src}
          muted={muted}
          playsInline
          preload="none"
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          onPlay={(e) => {
            setStatus("playing");
            setStarted(true);
            window.dispatchEvent(
              new CustomEvent(PLAY_EVENT, { detail: e.currentTarget }),
            );
          }}
          onPause={(e) => {
            if (!e.currentTarget.ended) setStatus("paused");
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration && barRef.current)
              barRef.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
          }}
          onEnded={() => {
            setStatus("idle");
            setStarted(false);
            if (barRef.current) barRef.current.style.transform = "scaleX(0)";
            onEnded?.();
          }}
          onError={() => setStatus("error")}
        />
      )}

      <div className="rg-player__poster" aria-hidden="true">
        {poster ? (
          <img
            src={poster}
            alt=""
            draggable={false}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <WovenArt seed={art} />
        )}
      </div>

      <button
        type="button"
        className="rg-player__hit"
        onClick={handleStage}
        aria-label={`${playing ? r.pause : r.play}${label ? `: ${label}` : ""}`}
      >
        <span className="rg-player__play" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z" />
          </svg>
        </span>
      </button>

      {children}

      {status === "error" && (
        <p className="rg-player__error" role="status">
          {r.videoMissing}
        </p>
      )}
      {started && (
        <>
          <span className="rg-player__bar" aria-hidden="true">
            <i ref={barRef} style={{ transform: "scaleX(0)" }} />
          </span>
          <button
            type="button"
            className="rg-player__mute"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? r.unmute : r.mute}
            aria-pressed={muted}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
              {muted ? (
                <path d="m15.5 9.5 5 5m0-5-5 5" fill="none" />
              ) : (
                <path
                  d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"
                  fill="none"
                />
              )}
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
