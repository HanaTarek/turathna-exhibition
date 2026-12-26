"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { applySound, canSetVolume, getSound, setSound, subscribeSound, toggleMute } from "@/lib/videoSound";

/** Speaker icon; its slider slides out on hover or keyboard focus (always out on touch screens). */
export function VolumeControl({ videoRef }) {
  const { t } = useLanguage();
  const r = t.craft;
  const { volume, muted } = useSyncExternalStore(subscribeSound, getSound, getSound);
  const [adjustable] = useState(canSetVolume); // only rendered after a tap, so `document` exists
  const silent = muted || volume === 0;
  const level = silent ? 0 : Math.round(volume * 100);

  useEffect(() => applySound(videoRef.current), [videoRef, volume, muted]);

  return (
    <div
      className="vol"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => (e.key.startsWith("Arrow") ? e.stopPropagation() : undefined)}
    >
      <button type="button" className="vol__btn" onClick={toggleMute} aria-label={silent ? r.unmute : r.mute} title={silent ? r.unmute : r.mute}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="vol__cone" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
          {silent ? <path d="m15.5 9.5 5 5m0-5-5 5" /> : <path d={volume < 0.5 ? "M15.5 9a4 4 0 0 1 0 6" : "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"} />}
        </svg>
      </button>
      {adjustable && (
        <input
          className="vol__range"
          dir="ltr"
          type="range"
          min="0"
          max="100"
          step="5"
          value={level}
          style={{ "--level": `${level}%` }}
          aria-label={r.volume}
          aria-valuetext={`${level}%`}
          onChange={(e) => {
            const next = Number(e.target.value) / 100;
            setSound({ volume: next, muted: next === 0 });
          }}
        />
      )}
    </div>
  );
}
