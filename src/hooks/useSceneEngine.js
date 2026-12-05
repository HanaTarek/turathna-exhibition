"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { PILLOWS } from "@/config/scene";
import { setPillowAngle, tapWobble } from "@/lib/sceneMath";
const NEVER = -1e9;
/**
 * The imperative "3D" engine, running in one requestAnimationFrame loop.
 *
 * It deliberately writes to DOM styles instead of React state: re-rendering
 * 60 times a second would be wasteful and janky. React owns the structure,
 * this hook owns the per-frame transforms.
 *
 * The viewpoint (pointer, or a slow idle drift) drives:
 *   depth parallax · object tilt · pillow turntable · light sheen
 */
export function useSceneEngine({ refs, layout, startedAt, reducedMotion }) {
  // latest values for the rAF loop without restarting it
  const layoutRef = useRef(layout);
  const reducedRef = useRef(reducedMotion);
  useLayoutEffect(() => {
    layoutRef.current = layout;
    reducedRef.current = reducedMotion;
  });
  const taps = useRef({ carpet: NEVER, cabinet: NEVER, wave: NEVER, pillows: PILLOWS.map(() => NEVER) });
  const tapCarpet = useCallback(
    (clientX) => {
      const now = performance.now();
      taps.current.carpet = now;
      taps.current.wave = now;
      const car = refs.carpet.current;
      const wave = refs.wave.current;
      if (car && wave) {
        const r = car.getBoundingClientRect();
        const ox = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100));
        wave.style.setProperty("--ox", `${ox}%`);
      }
    },
    [refs],
  );
  const tapCabinet = useCallback(() => {
    taps.current.cabinet = performance.now();
  }, []);
  const tapPillow = useCallback((i) => {
    taps.current.pillows[i] = performance.now();
  }, []);
  useEffect(() => {
    if (startedAt == null) return;
    let PX = 0;
    let PY = 0;
    let TX = 0;
    let TY = 0;
    let lastPtr = NEVER;
    let lastT = 0;
    let raf = 0;
    // pillow heights: measured when the layout changes, never inside the frame loop
    const heightOf = new WeakMap();
    const ro = new ResizeObserver((entries) => {
      for (const en of entries) heightOf.set(en.target, en.target.offsetHeight);
    });
    refs.pillows.current.forEach((h) => h && ro.observe(h.el));
    const onPointer = (e) => {
      const { vw, vh } = layoutRef.current;
      TX = (e.clientX / vw - 0.5) * 2;
      TY = (e.clientY / vh - 0.5) * 2;
      lastPtr = performance.now();
    };
    document.addEventListener("pointermove", onPointer);
    document.addEventListener("pointerdown", onPointer);
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(100, t - lastT || 16);
      lastT = t;
      if (document.hidden) return;
      const { u, Hu } = layoutRef.current;
      const now = performance.now();
      const still = reducedRef.current;
      if (still) {
        TX = TY = 0;
      } else if (now - lastPtr > 2500) {
        // idle drift
        TX = 0.7 * Math.sin(t / 4300);
        TY = 0.3 * Math.sin(t / 5700 + 1);
      }
      const f = 1 - Math.exp(-dt / 300);
      PX += (TX - PX) * f;
      PY += (TY - PY) * f;
      const tr = (k, ry, rx, extra = "") =>
        `perspective(1200px) translate3d(${-PX * k * u}px,${-PY * k * 0.6 * u}px,0) rotateY(${PX * ry}deg) rotateX(${-PY * rx}deg)${extra}`;
      const drift = `translate3d(${-PX * 0.5 * u}px,${-PY * 0.3 * u}px,0)`;
      const {
        backdrop,
        backdropFade,
        carpetShadow,
        cabinetShadow,
        carpet,
        cabinet,
        wave,
        pillows,
      } = refs;
      const zoomed = `${drift} scale(1.035)`;
      if (backdrop.current) backdrop.current.style.transform = zoomed;
      if (backdropFade.current) backdropFade.current.style.transform = zoomed;
      if (carpetShadow.current) carpetShadow.current.style.transform = drift;
      if (cabinetShadow.current) cabinetShadow.current.style.transform = drift;
      const tp = taps.current;
      const dc = tapWobble(now - tp.carpet);
      const db = tapWobble(now - tp.cabinet);
      // rug lies on the floor: presses down a touch when tapped
      if (carpet.current)
        carpet.current.style.transform = tr(
          0.5,
          0.8,
          0.4,
          ` translateY(${Hu * 0.006 * dc}px) scale(${1 + 0.004 * dc},${1 - 0.03 * dc})`,
        );
      // ripple travelling out from the tap point
      const w = wave.current;
      if (w) {
        const tw = (now - tp.wave) / 1000;
        if (tw >= 0 && tw < 1.5) {
          w.style.setProperty("--r", `${tw * 85}%`);
          w.style.opacity = String(Math.max(0, 1 - tw / 1.5) * 0.9);
        } else if (w.style.opacity !== "0") {
          w.style.opacity = "0";
        }
      }
      // heavy cabinet: no idle float, just a small rock when tapped
      if (cabinet.current) {
        cabinet.current.style.transform = tr(
          0.5,
          -3,
          0,
          ` rotateY(${db * -6}deg)`,
        );
        cabinet.current.style.setProperty("--sx", `${50 - PX * 32}%`);
      }
      // pillows: thrown in on an arc, land with a squash, then float with the parallax
      const FL = 0.85;
      PILLOWS.forEach((p, i) => {
        const h = pillows.current[i];
        if (!h) return;
        const height = heightOf.get(h.el) ?? 0;
        const e = still ? 9 : (now - startedAt) / 1000 - p.d;
        const q = Math.max(0, Math.min(1, e / FL));
        const tl = Math.max(0, e - FL);
        const dp = tapWobble(now - tp.pillows[i]);
        const left = p.x < 35;
        const lx = left ? -(p.x + 6) * u : (50 - p.x) * 0.8 * u;
        const ly = left ? height * 0.8 : height * 3.2;
        const ox = lx * (1 - q);
        const oy = ly * (1 - q) - height * 1.9 * 4 * q * (1 - q);
        const os = tl > 0 ? Math.exp(-6 * tl) * Math.sin(16 * tl) : 0; // landing squash, one small rebound
        const sc = 1 + 0.35 * (1 - q);
        const sx = 1 + 0.09 * os + 0.1 * dp;
        const sy = 1 - 0.2 * os - 0.22 * dp;
        const rot = (1 - q) * (left ? -40 : 30);
        h.el.style.opacity = String(q > 0 ? Math.min(1, q * 6) : 0);
        h.el.style.transform = `translate3d(${-PX * p.k * u + ox}px,${-PY * p.k * 0.6 * u + oy}px,0) rotate(${rot}deg) scale(${sc * sx},${sc * sy})`;
        h.sp.style.opacity = String(Math.pow(q, 3));
        h.sp.style.transform = `translate3d(${-PX * p.k * u}px,${-PY * p.k * 0.6 * u}px,0) scale(${(0.55 + 0.45 * q) * (1 + 0.05 * os)})`;
        setPillowAngle(h, p.a + (1 - q) * 60);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerdown", onPointer);
      // scene switched off (back to splash): hide the pillows so the next visitor sees the entrance again
      refs.pillows.current.forEach((h) => {
        if (!h) return;
        h.el.style.opacity = "0";
        h.sp.style.opacity = "0";
      });
      if (refs.wave.current) refs.wave.current.style.opacity = "0";
      ro.disconnect();
    };
  }, [startedAt, refs]);
  return { tapCarpet, tapCabinet, tapPillow };
}
/** Stable bundle of refs shared between <HomeScene/> (owner) and the engine. */
export function useSceneRefs() {
  const backdrop = useRef(null);
  const backdropFade = useRef(null);
  const carpetShadow = useRef(null);
  const cabinetShadow = useRef(null);
  const carpet = useRef(null);
  const cabinet = useRef(null);
  const wave = useRef(null);
  const pillows = useRef([]);
  const registerPillow = useCallback((index, handles) => {
    pillows.current[index] = handles;
  }, []);
  return useMemo(
    () => ({
      backdrop,
      backdropFade,
      carpetShadow,
      cabinetShadow,
      carpet,
      cabinet,
      wave,
      pillows,
      registerPillow,
    }),
    [registerPillow],
  );
}
