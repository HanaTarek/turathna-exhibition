"use client";
import { useLanguage } from "@/context/LanguageContext";
import { LoaderShape } from "./Loader";

/**
 * The loading screen shown AFTER the visitor touches "touch to begin": it stays until the whole hall (backdrop, carpet,
 * cabinet, pillows) is ready. Same cream background as the first loading screen, but a different design on purpose:
 * a gold ring that fills up around a breathing lotus, with its own words and a percentage.
 */
export function HallLoader({ progress = 0, done }) {
  const { t, lang } = useLanguage();
  const p = Math.min(Math.max(progress, 0), 1);
  const pct = Math.round(p * 100);
  const other = lang === "en" ? "ar" : "en";
  return (
    <div className="loader loader-enter loader--hall" role="status" aria-live="polite" aria-hidden={done}>
      <div className="hall-ring" aria-hidden="true">
        <svg className="hall-ring__svg" viewBox="0 0 100 100">
          <circle className="hall-ring__track" cx="50" cy="50" r="46" />
          <circle className="hall-ring__bar" cx="50" cy="50" r="46" pathLength="1" style={{ strokeDashoffset: 1 - p }} />
        </svg>
        <LoaderShape className="hall-lotus" />
      </div>
      <b>{t.hallLoading}</b>
      <span lang={other} dir={other === "en" ? "ltr" : "rtl"}>
        {t.hallLoadingSub}
      </span>
      <em className="loader-pct" dir="ltr" aria-hidden="true">
        {pct}%
      </em>
    </div>
  );
}
