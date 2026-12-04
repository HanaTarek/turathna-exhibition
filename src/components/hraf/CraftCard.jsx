"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { WovenArt } from "@/components/craft/WovenArt";
import { CROWN } from "@/config/crafts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cssVars } from "@/lib/cssVars";
import { cx } from "@/lib/cx";

/** Only the first cards are above the fold on every screen: those load right away, the rest wait. */
const EAGER_COUNT = 3;
/** Clips of the first cards are downloaded up front (a clip that has to start downloading when it is due stutters, most on mobile data). */
const PRELOAD_COUNT = 6;

/**
 * One large touch target: framed photo (+ optional video) + lotus crown + number + title + teaser.
 * The whole thing is a single <button>, so there is nothing else to tap.
 * `craft` is a hub summary (see toSummary in lib/crafts/normalize.js): slug, href, comingSoon, cardImage, cardVideo.
 * Video: the parent (HrafScreen) decides WHEN this card's clip plays (`play`) and whether it loops (`loop`, hover only).
 * The photo stays underneath the whole time; the clip only fades in once it is really playing.
 */
export function CraftCard({
  craft,
  label,
  teaser,
  num,
  index,
  play,
  loop,
  onHover,
  onVideoDone,
  onOpen,
}) {
  const reduced = useReducedMotion();
  const vref = useRef(null);
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const canVideo = Boolean(craft.cardVideo) && !reduced && !failed;
  const eager = index < EAGER_COUNT;

  useEffect(() => {
    const v = vref.current;
    if (!v) return;
    v.muted = true; // React does not reliably emit the `muted` attribute on hydrated pages
    if (!play) {
      v.pause(); // the `pause` event below hides the clip again (no setState in the effect)
      return;
    }
    if (!v.paused && !v.ended) return; // already running (e.g. the sequence was playing it when the pointer arrived): keep going, do not restart
    try {
      v.currentTime = 0;
    } catch {
      /* metadata not there yet: it starts from 0 anyway */
    }
    v.play()?.catch((err) => {
      // pause() / a new play() while this one is still starting rejects with AbortError: that is us, not a broken clip
      if (err?.name === "AbortError") return;
      setFailed(true); // codec / autoplay refused → stay on the photo, tell the parent to move on
      onVideoDone(craft.slug, true);
    });
  }, [play, canVideo, craft.slug, onVideoDone]);

  const handleEnded = useCallback(() => {
    setShown(false);
    onVideoDone(craft.slug, false);
  }, [craft.slug, onVideoDone]);

  const handleError = useCallback(() => {
    setFailed(true);
    onVideoDone(craft.slug, true);
  }, [craft.slug, onVideoDone]);

  return (
    <button
      type="button"
      className={cx("craft", craft.comingSoon && "craft--soon")}
      style={cssVars({ "--i": index })}
      onClick={() => onOpen(craft.href)}
      // a finger is not a hover: on touch screens pointerenter fires on every tap and pointerleave often never comes,
      // which left the sequence stuck on one card. Only a real mouse / pen hovers.
      onPointerEnter={(e) => e.pointerType !== "touch" && onHover(craft.slug)}
      onPointerLeave={(e) => e.pointerType !== "touch" && onHover(null)}
    >
      <span className="craft__media">
        <span className="craft__photo">
          {craft.cardImage ? (
            // `fill`: the frame (.craft__photo) sets the shape, so a Sanity image of any size just gets cropped to it
            <Image
              src={craft.cardImage}
              fill
              alt=""
              sizes="(max-width: 640px) 80vw, (orientation: portrait) 40vw, 28vw"
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
              draggable={false}
            />
          ) : (
            <WovenArt seed={index} /> // no photo yet: a drawn kilim instead of a broken image
          )}
          {canVideo && (
            <video
              ref={vref}
              className={shown ? "is-on" : undefined}
              src={craft.cardVideo}
              muted
              playsInline
              preload={index < PRELOAD_COUNT ? "auto" : "metadata"}
              loop={loop}
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
              onPlaying={() => setShown(true)}
              onPause={() => setShown(false)}
              onEnded={handleEnded}
              onError={handleError}
            />
          )}
        </span>
        <span className="craft__crown" aria-hidden="true">
          <img
            src={CROWN.src}
            width={CROWN.w}
            height={CROWN.h}
            alt=""
            draggable={false}
            decoding="async"
          />
        </span>
        <span className="craft__no" aria-hidden="true">
          {num}
        </span>
      </span>
      <span className="craft__text">
        <span className="craft__label">{label}</span>
        <span className="craft__teaser">{teaser}</span>
      </span>
    </button>
  );
}
