"use client";
import { useEffect } from "react";
/** Reports an element's border-box height (also when fonts / language change it). */
export function useElementHeight(ref, onHeight) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => onHeight(el.offsetHeight);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, onHeight]);
}
