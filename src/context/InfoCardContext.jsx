"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { TIMING } from "@/config/scene";
const InfoCardContext = createContext(null);
/** Elements carrying this attribute open the card; clicking anywhere else closes it. */
export const INFO_TARGET_ATTR = "data-info-target";
export function InfoCardProvider({ children }) {
  const [info, setInfo] = useState({ open: false, key: null, anchor: null });
  const timer = useRef(undefined);
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setInfo((s) => (s.open ? { ...s, open: false } : s));
  }, []);
  const show = useCallback(
    (key, el, x) => {
      const r = el.getBoundingClientRect();
      setInfo({
        open: true,
        key,
        anchor: {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          bottom: r.bottom,
          x: x ?? null,
        },
      });
      clearTimeout(timer.current);
      timer.current = setTimeout(hide, TIMING.infoAutoHideMs);
    },
    [hide],
  );
  useEffect(() => {
    const onPointerDown = (e) => {
      const target = e.target;
      if (!target?.closest(`[${INFO_TARGET_ATTR}],.info-card`)) hide();
    };
    const onKey = (e) => e.key === "Escape" && hide();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", hide);
      clearTimeout(timer.current);
    };
  }, [hide]);
  const value = useMemo(() => ({ info, show, hide }), [info, show, hide]);
  return <InfoCardContext.Provider value={value}>{children}</InfoCardContext.Provider>;
}
export function useInfoCard() {
  const ctx = useContext(InfoCardContext);
  if (!ctx) throw new Error("useInfoCard must be used inside <InfoCardProvider>");
  return ctx;
}
