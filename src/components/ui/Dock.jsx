"use client";
import { useEffect, useRef } from "react";
import { SITE } from "@/config/site";
import { TIMING } from "@/config/scene";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useOpenRoute } from "@/hooks/useOpenRoute";
import { Toast, useToast } from "./Toast";
/** Bottom block of the home screen: tagline + the two main actions. */
export function Dock() {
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
  return (
    <div ref={root} className="ui dock">
      <p className="tag">{t.tag}</p>
      <nav className="btns" aria-label={t.mainNavAria}>
        <button ref={primary} type="button" className="btn p" onClick={() => open(SITE.routes.journey)}>
          {t.journey}
        </button>
        <button type="button" className="btn" onClick={() => open(SITE.routes.makers)}>
          {t.makers}
        </button>
      </nav>
      <Toast visible={toast.visible}>{t.soon}</Toast>
    </div>
  );
}
