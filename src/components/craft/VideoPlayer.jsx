// PLACE AT: src/components/craft/VideoPlayer.jsx  (NEW FILE)
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { attachHls, isHlsSource } from "@/lib/hlsAttach";
import { seekBy, SKIP_SECONDS } from "@/lib/videoSeek";
import { applySound, toggleMute } from "@/lib/videoSound";
import { toggleFullscreen } from "@/lib/videoChrome";
import { useImgReady } from "@/lib/useImgReady";
import { VideoControls } from "./VideoControls";
import { WovenArt } from "./WovenArt";
import "@/styles/video-controls.css";

const PLAY_EVENT = "craft:videoplay";

/**
 * One clip with a poster, a big play button, and a YouTube-style control bar (<VideoControls/>).
 * - Keyboard, while the player has focus: J = back 10 s, L = forward 10 s, M = mute, K = play / pause, F = full screen.
 * - Only one clip plays at a time on the page: starting one pauses the others (PLAY_EVENT).
 * - `active={false}` pauses it (the slideshow uses this when you swipe to another slide).
 * - A missing / broken file never throws: the stage shows a short "not available" message instead.
 * - Nothing is downloaded until the first tap, so the page stays light on a kiosk.
 * - `fallbackSrc` (optional): a plain .mp4 of the same clip. If the HLS stream cannot be played (blocked, deleted, broken
 *   address, unsupported), the player switches to this mp4 by itself instead of showing "video not available".
 * - Loading indicator: a spinner appears the moment the viewer taps play (until the first picture), and again whenever the
 *   video runs out of buffered data while playing (`waiting`). During playback it only shows after a short delay, so a tiny
 *   hiccup does not flash it. It never blocks touches: tapping still pauses.
 * - `src` can be a plain .mp4 or an HLS stream (.m3u8): HLS starts after the first 2-second piece and adapts its quality
 *   to the connection (see src/lib/hlsAttach.js).
 * `children` is an overlay drawn over the poster (the caption); it never blocks touches.
 */
export function VideoPlayer({
  src: streamSrc,
  fallbackSrc,
  poster,
  art = 0,
  label,
  active = true,
  posterEager = false,
  onActivate,
  onEnded,
  className,
  children,
}) {
  const { t } = useLanguage();
  const r = t.craft;
  const ref = useRef(null);
  const hlsRef = useRef(null); // promise of the HLS connection: made on the first tap, reused after, closed on unmount
  const [fellBack, setFellBack] = useState(false); // true once the stream failed and the mp4 took over
  const wantPlay = useRef(false); // the viewer had tapped play when the stream failed: start the mp4 for them
  const src = fellBack && fallbackSrc ? fallbackSrc : streamSrc;
  const isHls = Boolean(src && src.endsWith(".m3u8"));
  const [status, setStatus] = useState("idle"); // idle | playing | paused | error
  const [started, setStarted] = useState(false); // true from the first frame until the clip ends
  const { ready: posterReady, imgProps: posterImg } = useImgReady(poster); // shimmer until the poster arrives, then fade it in
  const [buffering, setBuffering] = useState(false); // waiting for data: at the start (after the tap) or in the middle of playback
  const [showSpinner, setShowSpinner] = useState(false); // `buffering`, but delayed while playing so short stalls do not flash it

  useEffect(() => {
    if (!isHls) return;
    const warm = () => import("hls.js"); // only fetches the library; nothing plays yet
    const id =
      "requestIdleCallback" in window
        ? requestIdleCallback(warm, { timeout: 4000 })
        : setTimeout(warm, 2000);
    return () =>
      "cancelIdleCallback" in window
        ? cancelIdleCallback(id)
        : clearTimeout(id);
  }, [isHls]);

  // the spinner: at once before the first picture, after a short delay once the clip is running
  useEffect(() => {
    if (!buffering) {
      setShowSpinner(false);
      return;
    }
    const id = setTimeout(() => setShowSpinner(true), started ? 450 : 0);
    return () => clearTimeout(id);
  }, [buffering, started]);

  // one clip at a time
  useEffect(() => {
    const onOtherPlays = (e) => {
      if (e.detail !== ref.current) ref.current?.pause();
    };
    window.addEventListener(PLAY_EVENT, onOtherPlays);
    return () => window.removeEventListener(PLAY_EVENT, onOtherPlays);
  }, []);

  // leaving the page (or a new source) → close the HLS connection
  useEffect(
    () => () => {
      const connection = hlsRef.current;
      hlsRef.current = null;
      connection?.then((h) => h.destroy()).catch(() => {});
    },
    [src],
  );

  // swiped away → stop (the `pause` event below updates the state)
  useEffect(() => {
    if (!active) ref.current?.pause();
  }, [active]);

  /** The stream failed: close it and, when there is an mp4, switch to it (and keep playing if the viewer had pressed play). */
  const failStream = useCallback(() => {
    console.warn(`[video] the stream failed${fallbackSrc && !fellBack ? ", switching to the mp4" : " and there is no mp4 to fall back to"}: ${streamSrc}`);
    const connection = hlsRef.current;
    hlsRef.current = null;
    connection?.then((h) => h.destroy()).catch(() => {});
    if (fallbackSrc && !fellBack) {
      wantPlay.current = true;
      setStatus("idle");
      setFellBack(true); // still loading: the spinner stays on while the mp4 takes over
    } else {
      setBuffering(false);
      setStatus("error");
    }
  }, [fallbackSrc, fellBack, streamSrc]);

  // the mp4 has taken over: load it and start playing
  useEffect(() => {
    const v = ref.current;
    if (!fellBack || !v || !wantPlay.current) return;
    wantPlay.current = false;
    v.load();
    v.play().catch((err) => {
      if (err?.name === "AbortError") return;
      setBuffering(false);
      setStatus("error");
    });
  }, [fellBack]);

  const toggle = useCallback(async () => {
    const v = ref.current;
    if (!src || !v) {
      setStatus("error");
      return;
    }
    if (!v.paused) {
      v.pause();
      return;
    }
    setBuffering(true); // instant feedback on the tap: loading the player library and the first piece can take a moment
    if (isHlsSource(src)) {
      // first tap: load the player library and connect the stream (a second tap meanwhile reuses the same promise)
      if (!hlsRef.current) {
        hlsRef.current = attachHls(v, src, { onFatal: failStream });
        hlsRef.current.catch(() => {
          hlsRef.current = null;
        });
      }
      try {
        await hlsRef.current;
      } catch {
        failStream();
        return;
      }
    }
    try {
      await v.play();
    } catch (err) {
      if (err?.name === "AbortError") return; // we paused it ourselves while it was starting
      setBuffering(false);
      setStatus("error");
    }
  }, [src, failStream]);

  const handleStage = () => {
    if (!active && onActivate) onActivate();
    else toggle();
  };

  // e.code, not e.key: J and L also work with an Arabic keyboard layout
  const onShortcut = (e) => {
    if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyJ") seekBy(ref.current, -SKIP_SECONDS);
    else if (e.code === "KeyL") seekBy(ref.current, SKIP_SECONDS);
    else if (e.code === "KeyM") toggleMute();
    else if (e.code === "KeyK") toggle();
    else if (e.code === "KeyF") toggleFullscreen(e.currentTarget);
    else if (document.fullscreenElement && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.stopPropagation(); // in full screen the arrows seek; they must not change the slide behind
      seekBy(ref.current, e.key === "ArrowLeft" ? -5 : 5);
    }
  };

  const playing = status === "playing";
  return (
    <div
      className={cx(
        "rg-player",
        playing && "is-playing",
        started && "is-started",
        status === "error" && "is-error",
        showSpinner && "is-loading",
        className,
      )}
      onKeyDown={onShortcut}
    >
      {src && (
        <video
          ref={ref}
          src={isHlsSource(src) ? undefined : src} // an HLS stream is connected by hls.js on the first tap
          playsInline
          preload="none"
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          onPlay={(e) => {
            setStatus("playing");
            applySound(e.currentTarget); // before any sound: keep the visitor’s volume
            window.dispatchEvent(
              new CustomEvent(PLAY_EVENT, { detail: e.currentTarget }),
            );
          }}
          // the poster stays until a real picture is playing (an HLS stream needs a moment for its first piece)
          onPlaying={() => {
            setStarted(true);
            setBuffering(false);
          }}
          // ran out of data (slow connection, seeking, a quality switch): show the spinner until it can play again
          onWaiting={(e) => {
            if (!e.currentTarget.paused) setBuffering(true);
          }}
          onCanPlay={(e) => {
            if (!e.currentTarget.paused) setBuffering(false);
          }}
          onPause={(e) => {
            setBuffering(false);
            if (!e.currentTarget.ended) setStatus("paused");
          }}
          onEnded={(e) => {
            const v = e.currentTarget;
            // An `ended` long before the real end is a flaky stream, not a finished clip: never advance the carousel on it.
            if (v.duration > 1 && v.currentTime < v.duration - 0.5) {
              console.warn(`[video] "${label}" said "ended" at ${v.currentTime.toFixed(1)}s of ${v.duration.toFixed(1)}s: resuming`);
              v.play().catch(() => {});
              return;
            }
            setBuffering(false);
            setStatus("idle");
            setStarted(false);
            if (document.fullscreenElement?.contains(v)) document.exitFullscreen();
            onEnded?.();
          }}
          onError={() => {
            if (isHls) failStream();
            else {
              setBuffering(false);
              setStatus("error");
            }
          }}
        />
      )}

      <div className="rg-player__poster" aria-hidden="true">
        {poster ? (
          <>
            <span className={cx("rg-skel", posterReady && "is-done")} />
            <img
              className={cx("rg-fade", posterReady && "is-ready")}
              src={poster}
              alt=""
              width={1000}
              height={556}
              draggable={false}
              loading={posterEager ? "eager" : "lazy"}
              fetchPriority={posterEager ? "high" : undefined}
              decoding="async"
              {...posterImg}
            />
          </>
        ) : (
          <WovenArt seed={art} />
        )}
      </div>

      <button
        type="button"
        className="rg-player__hit"
        onClick={handleStage}
        onDoubleClick={(e) => started && toggleFullscreen(e.currentTarget.parentElement)}
        aria-label={`${playing ? r.pause : r.play}${label ? `: ${label}` : ""}`}
      >
        <span className="rg-player__play" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z" />
          </svg>
        </span>
      </button>

      {children}

      {showSpinner && (
        <div
          className="rg-player__loading"
          role="status"
          aria-label={r.loading}
        >
          <span className="rg-spinner" aria-hidden="true" />
        </div>
      )}

      {status === "error" && (
        <p className="rg-player__error" role="status">
          {r.videoMissing}
        </p>
      )}
      {started && (
        <>
          {/* only on the slide in front: its neighbours are previews */}
          {active && (
            <>
              <VideoControls videoRef={ref} playing={playing} onToggle={toggle} />
            </>
          )}
        </>
      )}
    </div>
  );
}
