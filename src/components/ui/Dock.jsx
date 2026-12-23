"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderShape } from "@/components/splash/Loader";
import { days, useRoundStatus } from "@/components/ui/RoundStatus";
import { ROUND_TEXT, yearText } from "@/i18n/rounds";
import { SITE } from "@/config/site";
import { CROWN } from "@/config/crafts";
import { TIMING } from "@/config/scene";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useOpenRoute } from "@/hooks/useOpenRoute";
import { pick } from "@/lib/pick";
import { Toast, useToast } from "./Toast";

/** how long the emblem draws before the next page is requested */
const DRAW_MS = 700;
/** Bottom block of the home screen: exhibition name, dates, venue + the main action and a text link (+ an empty row kept free for the About cue when `hasCue`; the cue itself is drawn by AboutLayer). */
export function Dock({ hasCue = false, about = null }) {
  const { t, lang } = useLanguage();
  const { phase, viaKeyRef } = useKiosk();
  const { setDockHeight } = useLayout();
  const toast = useToast();
  const { round, status } = useRoundStatus();
  const key = lang === "en" ? "en" : "ar";
  const hall = ROUND_TEXT[key].hall;
  const ended = status?.phase === "past";
  const details = (!round?.startDate || (status && !ended)) && (about?.dates || about?.venue);
  const root = useRef(null);
  const primary = useRef(null);
  useElementHeight(root, setDockHeight);
  // keyboard users land on the first action once the home screen has settled
  useEffect(() => {
    if (phase !== "home" || !viaKeyRef.current) return;
    const id = setTimeout(() => primary.current?.focus({ preventScroll: true }), TIMING.keyboardFocusDelayMs);
    return () => clearTimeout(id);
  }, [phase, viaKeyRef]);
  const open = useOpenRoute(toast.show);

  // the tapped button shows the loading state until this screen is replaced by the next page
  const [loading, setLoading] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (name) => {
    const url = SITE.routes[name];
    if (loading) return;
    if (!url) return open(url); // no page yet: "Coming soon"
    setLoading(name);
    timer.current = setTimeout(() => open(url), DRAW_MS);
  };
  const button = (name, extra, ref) => (
    <button
      ref={ref}
      type="button"
      className={`btn${extra}${loading === name ? " is-loading" : ""}`}
      aria-busy={loading === name}
      onClick={() => go(name)}
    >
      <span className="btn-label">{t[name]}</span>
      {loading === name && <LoaderShape className="btn-shape" />}
    </button>
  );
  return (
    <div ref={root} className="ui dock">
      <header className="expo">
        <img className="expo__lotus" src={CROWN.src} width={CROWN.w} height={CROWN.h} alt="" aria-hidden="true" draggable={false} />
        <p className="expo__name">{t.exhibitionName}</p>
        {details && (
          <p className="expo__meta">
            {about.dates && <span>{pick(about.dates, lang)}</span>}
            {about.venue && <span>{pick(about.venue, lang)}</span>}
          </p>
        )}
        {ended && (
          <div className="expo__round">
            <p className="expo__round-lead">{hall.ended(yearText(status.year, key))}</p>
            <p>{hall.next(yearText(status.next, key))}</p>
          </div>
        )}
        {status && !ended && (
          <p className="expo__round expo__round-lead">{status.phase === "live" ? hall.live(yearText(status.year, key)) : hall.soon(yearText(status.year, key), days(status.days, key))}</p>
        )}
      </header>
      <nav className="btns" aria-label={t.mainNavAria}>
        {button("journey", " p", primary)}
        {button("makers", "")}
      </nav>
      {hasCue && <div className="dock__cue" aria-hidden="true" />}
      <Toast visible={toast.visible}>{t.soon}</Toast>
    </div>
  );
}
