"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

const easeOut = (t) => 1 - (1 - t) ** 3;

/** A number that climbs from 0 to `target` once `active` is true (instantly with reduced motion). */
export function useCountUp(target, active, durationMs = 1600) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    if (reduced) {
      setValue(target);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / durationMs);
      setValue(target * easeOut(p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target, durationMs, reduced]);
  return value;
}
