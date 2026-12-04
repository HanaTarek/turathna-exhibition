"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { computeLayout } from "@/lib/layout";
const LayoutContext = createContext(null);
export function LayoutProvider({ children }) {
  const [viewport, setViewport] = useState(null);
  const [dockH, setDockHeight] = useState(0);
  const [hintH, setHintHeight] = useState(0);
  useEffect(() => {
    const measure = () => setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const layout = useMemo(
    () => (viewport ? computeLayout(viewport.vw, viewport.vh, dockH, hintH) : null),
    [viewport, dockH, hintH],
  );
  const stableDock = useCallback((h) => setDockHeight((p) => (p === h ? p : h)), []);
  const stableHint = useCallback((h) => setHintHeight((p) => (p === h ? p : h)), []);
  const value = useMemo(
    () => ({ layout, setDockHeight: stableDock, setHintHeight: stableHint }),
    [layout, stableDock, stableHint],
  );
  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}
export function useLayout() {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error("useLayout must be used inside <LayoutProvider>");
  return ctx;
}
/** For components rendered only after the first measurement (see <KioskShell/>). */
export function useReadyLayout() {
  const { layout } = useLayout();
  if (!layout) throw new Error("useReadyLayout called before the viewport was measured");
  return layout;
}
