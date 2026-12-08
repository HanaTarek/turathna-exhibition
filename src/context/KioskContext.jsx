"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PRELOAD_ASSETS, TIMING } from "@/config/scene";
import { useInfoCard } from "@/context/InfoCardContext";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloadAssets } from "@/hooks/usePreloadAssets";
import { useWakeLock } from "@/hooks/useWakeLock";
const KioskContext = createContext(null);
/**
 * Owns the kiosk state machine:
 *   splash ──touch/key──▶ home ──idle──▶ splash ──idle──▶ home …
 * plus global input listeners, wake-lock, and the "next visitor starts in Arabic" reset.
 */
export function KioskProvider({ children }) {
  const { setLang } = useLanguage();
  const { hide: hideInfo } = useInfoCard();
  const [phase, setPhase] = useState("splash");
  const [cursorHidden, setCursorHidden] = useState(false);
  const phaseRef = useRef("splash");
  const lastActivity = useRef(0);
  const viaKeyRef = useRef(false);
  const { ready: assetsReady, progress } = usePreloadAssets(
    PRELOAD_ASSETS,
    TIMING.fontsMaxWaitMs,
    TIMING.loaderMaxWaitMs,
  );
  const readyRef = useRef(false);
  useWakeLock();
  const markActivity = useCallback(() => {
    lastActivity.current = performance.now();
  }, []);
  const changePhase = useCallback((next) => {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const goHome = useCallback(() => {
    markActivity();
    changePhase("home");
  }, [changePhase, markActivity]);
  /* ---- loading finished: start counting idle time from now ---- */
  useEffect(() => {
    readyRef.current = assetsReady;
    if (assetsReady) markActivity();
  }, [assetsReady, markActivity]);
  /* ---- global input: any touch / key wakes the splash ---- */
  useEffect(() => {
    markActivity();
    const onPointerDown = () => {
      viaKeyRef.current = false;
      markActivity();
      if (readyRef.current && phaseRef.current === "splash") goHome();
    };
    const onPointerMove = () => markActivity();
    const onKeyDown = (e) => {
      viaKeyRef.current = true;
      markActivity();
      if (e.key === "f" || e.key === "F") {
        // F toggles fullscreen (handy for kiosk setup)
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.();
      } else if (readyRef.current && phaseRef.current === "splash" && e.key !== "Tab") {
        goHome();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [goHome, markActivity]);
  /* ---- idle timer: hide cursor, auto-switch phases ---- */
  useEffect(() => {
    const id = setInterval(() => {
      if (!readyRef.current) return;
      const idle = performance.now() - lastActivity.current;
      setCursorHidden(idle > TIMING.cursorHideMs);
      const limit = phaseRef.current === "splash" ? TIMING.splashAutoMs : TIMING.homeIdleMs;
      if (idle > limit) {
        markActivity();
        changePhase(phaseRef.current === "splash" ? "home" : "splash");
      }
    }, 1000);
    return () => clearInterval(id);
  }, [changePhase, markActivity]);
  /* ---- back to splash: next visitor starts fresh, in Arabic ---- */
  useEffect(() => {
    if (phase !== "splash") return;
    hideInfo();
    setLang("ar");
    const active = document.activeElement;
    if (active?.closest(".dock, .lang-toggle")) active.blur();
  }, [phase, hideInfo, setLang]);
  const value = useMemo(
    () => ({ phase, assetsReady, progress, cursorHidden, viaKeyRef, goHome, markActivity }),
    [phase, assetsReady, progress, cursorHidden, goHome, markActivity],
  );
  return <KioskContext.Provider value={value}>{children}</KioskContext.Provider>;
}
export function useKiosk() {
  const ctx = useContext(KioskContext);
  if (!ctx) throw new Error("useKiosk must be used inside <KioskProvider>");
  return ctx;
}
