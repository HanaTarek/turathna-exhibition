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
  /* <HomeScene/> reports here once ALL the hall's images (photo, carpet, cabinet, cushions) are loaded AND decoded.
     A touch before that does NOT open a half-empty hall: the splash stays, its "touch to begin" prompt turns into a
     loading indicator (`waitingHall`), and the hall opens the moment the last image is ready. */
  const hallReadyRef = useRef(false);
  const waitingRef = useRef(false);
  const waitTimer = useRef(null);
  const [waitingHall, setWaitingHall] = useState(false);
  useWakeLock();
  const markActivity = useCallback(() => {
    lastActivity.current = performance.now();
  }, []);
  const changePhase = useCallback((next) => {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const finishWait = useCallback(() => {
    clearTimeout(waitTimer.current);
    waitingRef.current = false;
    setWaitingHall(false);
    markActivity();
    changePhase("home");
  }, [changePhase, markActivity]);
  const goHome = useCallback(() => {
    markActivity();
    if (hallReadyRef.current) {
      changePhase("home");
      return;
    }
    if (waitingRef.current) return; // already waiting: more touches change nothing
    waitingRef.current = true;
    setWaitingHall(true);
    // safety net: a stuck download must never leave the kiosk on the splash for ever
    waitTimer.current = setTimeout(finishWait, TIMING.hallMaxWaitMs);
  }, [changePhase, finishWait, markActivity]);
  const reportHallReady = useCallback(() => {
    hallReadyRef.current = true;
    if (waitingRef.current) finishWait();
  }, [finishWait]);
  useEffect(() => () => clearTimeout(waitTimer.current), []);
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
      if (waitingRef.current) return; // loading the hall: the idle clock does not run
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
    () => ({
      phase,
      assetsReady,
      progress,
      cursorHidden,
      waitingHall,
      viaKeyRef,
      goHome,
      reportHallReady,
      markActivity,
    }),
    [phase, assetsReady, progress, cursorHidden, waitingHall, goHome, reportHallReady, markActivity],
  );
  return <KioskContext.Provider value={value}>{children}</KioskContext.Provider>;
}
export function useKiosk() {
  const ctx = useContext(KioskContext);
  if (!ctx) throw new Error("useKiosk must be used inside <KioskProvider>");
  return ctx;
}
