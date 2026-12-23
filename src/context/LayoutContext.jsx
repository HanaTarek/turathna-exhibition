"use client";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";
import { computeLayout } from "@/lib/layout";
const LayoutContext = createContext(null);
export function LayoutProvider({ children }) {
  const [viewport, setViewport] = useState(null);
  const [dockH, setDockHeight] = useState(0);
  const [hintH, setHintHeight] = useState(0);
  const [titleH, setTitleHeight] = useState(0);
  // useLayoutEffect (not useEffect): measure BEFORE the first paint, so the frame corners and the header padding
  // are there on the very first frame. With useEffect the page painted once without them, then they popped in.
  useLayoutEffect(() => {
    let raf = 0;
    const measure = () =>
      setViewport((p) =>
        p && p.vw === window.innerWidth && p.vh === window.innerHeight
          ? p
          : { vw: window.innerWidth, vh: window.innerHeight },
      );
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure); // at most one re-render per frame while resizing
    };
    measure();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  const layout = useMemo(
    () => (viewport ? computeLayout(viewport.vw, viewport.vh, dockH, hintH) : null),
    [viewport, dockH, hintH],
  );
  const stableDock = useCallback((h) => setDockHeight((p) => (p === h ? p : h)), []);
  const stableHint = useCallback((h) => setHintHeight((p) => (p === h ? p : h)), []);
  const value = useMemo(
    () => ({ layout, titleH, setDockHeight: stableDock, setHintHeight: stableHint, setTitleHeight }),
    [layout, titleH, stableDock, stableHint],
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
