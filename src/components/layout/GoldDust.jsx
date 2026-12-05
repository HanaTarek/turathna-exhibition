"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
const COUNT = 70;
/** Slowly rising gold dust on a full-screen canvas. Disabled with reduced motion, paused while the tab is hidden. */
export function GoldDust() {
  const canvas = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || reduced) return;
    let W = 0;
    let H = 0;
    const resize = () => {
      const d = 1; // tiny soft dots: no need for retina resolution (4× fewer pixels to clear every frame)
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1 + Math.random() * 2.4,
      v: 0.2 + Math.random() * 0.6,
      o: Math.random() * 9,
      a: 0.4 + Math.random() * 0.6,
    }));
    let raf = 0;
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      ctx.clearRect(0, 0, W, H);
      const scale = Math.max(1, W / 1200); // once per frame, not once per particle
      for (const p of particles) {
        p.y -= p.v;
        p.x += Math.sin(t / 1500 + p.o) * 0.3;
        if (p.y < -10) {
          p.y = H + 10;
          p.x = Math.random() * W;
        }
        ctx.fillStyle = `rgba(214,160,52,${(0.25 + 0.55 * Math.abs(Math.sin(t / 900 + p.o))) * p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility(); // starts it (or not, if the tab is already hidden)
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);
  return <canvas ref={canvas} className="gold-dust" aria-hidden="true" />;
}
