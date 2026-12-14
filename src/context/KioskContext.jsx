"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HALL_ASSETS, SPLASH_ASSETS, TIMING } from "@/config/scene";
import { useInfoCard } from "@/context/InfoCardContext";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloadAssets } from "@/hooks/usePreloadAssets";
import { useWakeLock } from "@/hooks/useWakeLock";
const KioskContext = createContext(null);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const decodeImage = (src) => {
  const img = new Image();
  img.src = src;
  return img.decode().catch(() => undefined); // a broken image never blocks
};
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
    SPLASH_ASSETS,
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
  /* ---- splash → loading screen (until the hall images are ready) → hall ---- */
  const [entering, setEntering] = useState(false);
  const enteringRef = useRef(false);
  const goHome = useCallback(async () => {
    markActivity();
    if (enteringRef.current || phaseRef.current === "home") return;
    enteringRef.current = true;
    setEntering(true);
    const images = Promise.all(HALL_ASSETS.map(decodeImage));
    await Promise.all([Promise.race([images, wait(TIMING.loaderMaxWaitMs)]), wait(TIMING.enterMinMs)]);
    changePhase("home");
    await wait(TIMING.enterCoverMs);
    markActivity();
    enteringRef.current = false;
    setEntering(false);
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
      if (!readyRef.current || enteringRef.current) return;
      const idle = performance.now() - lastActivity.current;
      setCursorHidden(idle > TIMING.cursorHideMs);
      const limit = phaseRef.current === "splash" ? TIMING.splashAutoMs : TIMING.homeIdleMs;
      if (idle > limit) {
        markActivity();
        if (phaseRef.current === "splash") goHome();
        else changePhase("splash");
      }
    }, 1000);
    return () => clearInterval(id);
  }, [changePhase, goHome, markActivity]);
  /* ---- back to splash: next visitor starts fresh, in Arabic ---- */
  useEffect(() => {
    if (phase !== "splash") return;
    hideInfo();
    setLang("ar");
    const active = document.activeElement;
    if (active?.closest(".dock, .lang-toggle")) active.blur();
  }, [phase, hideInfo, setLang]);
  const value = useMemo(
    () => ({ phase, entering, assetsReady, progress, cursorHidden, viaKeyRef, goHome, markActivity }),
    [phase, entering, assetsReady, progress, cursorHidden, goHome, markActivity],
  );
  return <KioskContext.Provider value={value}>{children}</KioskContext.Provider>;
}
export function useKiosk() {
  const ctx = useContext(KioskContext);
  if (!ctx) throw new Error("useKiosk must be used inside <KioskProvider>");
  return ctx;
}
