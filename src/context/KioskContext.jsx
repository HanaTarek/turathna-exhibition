"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HALL_ASSETS, SPLASH_ASSETS, TIMING } from "@/config/scene";
import { useInfoCard } from "@/context/InfoCardContext";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloadAssets } from "@/hooks/usePreloadAssets";
import { useWakeLock } from "@/hooks/useWakeLock";
import { isKiosk } from "@/lib/kiosk";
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
  /* ---- hall images: start downloading as soon as the splash is on screen (never before, so the first loader only
          waits for the logo + frame), and report progress for the loading screen shown after the touch ---- */
  const [hallProgress, setHallProgress] = useState(0);
  const hallRef = useRef(null);
  const loadHall = useCallback(() => {
    if (!hallRef.current) {
      let done = 0;
      hallRef.current = Promise.all(
        HALL_ASSETS.map((src) =>
          decodeImage(src).then(() => {
            done += 1;
            setHallProgress(done / HALL_ASSETS.length);
          }),
        ),
      );
    }
    return hallRef.current;
  }, []);
  useEffect(() => {
    if (assetsReady) loadHall();
  }, [assetsReady, loadHall]);
  /* <HomeScene/> reports here once every image it really shows (backdrop, carpet, cabinet, pillows) is decoded */
  const hallDom = useRef(null);
  if (!hallDom.current) {
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    hallDom.current = { promise, resolve };
  }
  const reportHallReady = useCallback(() => hallDom.current.resolve(), []);
  /* ---- splash → loading screen (until ALL the hall images are ready) → hall ---- */
  const [entering, setEntering] = useState(false);
  const enteringRef = useRef(false);
  const goHome = useCallback(async () => {
    markActivity();
    if (enteringRef.current || phaseRef.current === "home") return;
    enteringRef.current = true;
    setEntering(true);
    const hall = Promise.all([loadHall(), hallDom.current.promise]);
    await Promise.all([Promise.race([hall, wait(TIMING.hallMaxWaitMs)]), wait(TIMING.enterMinMs)]);
    changePhase("home");
    await wait(TIMING.enterCoverMs);
    markActivity();
    enteringRef.current = false;
    setEntering(false);
  }, [changePhase, loadHall, markActivity]);
  /* ---- the hall's logo: back to the opening screen ---- */
  const goSplash = useCallback(() => {
    markActivity();
    changePhase("splash");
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
      if (isKiosk() && limit && idle > limit) {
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
    if (isKiosk()) setLang("ar"); // personal devices keep the language they chose
    const active = document.activeElement;
    if (active?.closest(".dock, .lang-toggle")) active.blur();
  }, [phase, hideInfo, setLang]);
  const value = useMemo(
    () => ({ phase, entering, assetsReady, progress, hallProgress, cursorHidden, viaKeyRef, goHome, goSplash, markActivity, reportHallReady }),
    [phase, entering, assetsReady, progress, hallProgress, cursorHidden, goHome, goSplash, markActivity, reportHallReady],
  );
  return <KioskContext.Provider value={value}>{children}</KioskContext.Provider>;
}
export function useKiosk() {
  const ctx = useContext(KioskContext);
  if (!ctx) throw new Error("useKiosk must be used inside <KioskProvider>");
  return ctx;
}
