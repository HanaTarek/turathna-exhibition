"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderShape } from "@/components/splash/Loader";
import { SITE } from "@/config/site";
import { TIMING } from "@/config/scene";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useOpenRoute } from "@/hooks/useOpenRoute";
import { Toast, useToast } from "./Toast";

/** how long the emblem draws before the next page is requested */
const DRAW_MS = 700;
/** Bottom block of the home screen: tagline + the two main actions (+ an empty row kept free for the About cue when `hasCue`; the cue itself is drawn by AboutLayer). */
export function Dock({ hasCue = false }) {
  const { t } = useLanguage();
  const { phase, viaKeyRef } = useKiosk();
  const { setDockHeight } = useLayout();
  const toast = useToast();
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
      <p className="tag">{t.tag}</p>
      <nav className="btns" aria-label={t.mainNavAria}>
        {button("journey", " p", primary)}
        {button("makers", "")}
      </nav>
      {hasCue && <div className="dock__cue" aria-hidden="true" />}
      <Toast visible={toast.visible}>{t.soon}</Toast>
    </div>
  );
}
