"use client";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";

/** One chevron of the cascade (two are drawn, in teal and gold, and light up one after the other). */
const Chevron = ({ tone }) => (
  <svg className={`ab-cue__chev ab-cue__chev--${tone}`} viewBox="0 0 24 14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 3l9 8 9-8" />
  </svg>
);

/** The "discover the exhibition" cue, in the dock's reserved row: a short label over a cascade of two arrows. No box, no border. */
export function ScrollCue({ hidden, onClick }) {
  const { t } = useLanguage();
  return (
    <button type="button" className={cx("ab-cue", hidden && "is-hidden")} aria-label={t.aboutCueAria} tabIndex={hidden ? -1 : 0} onClick={onClick}>
      <span className="ab-cue__label">{t.aboutCue}</span>
      <span className="ab-cue__arrows" aria-hidden="true">
        <Chevron tone="teal" />
        <Chevron tone="gold" />
      </span>
    </button>
  );
}
