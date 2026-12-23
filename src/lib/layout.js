import { AR, G } from "@/config/scene";
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function homeLogoTarget(vw, vh, portrait) {
  // wide screens have room to spare, and the logo is the identity: a third larger there
  const h = Math.min(vh * (portrait ? 0.265 : 0.35), (vw * 0.6) / AR);
  return { cy: Math.max(vh * 0.2, h / 2 + vh * 0.03), h };
}
/** logo + "touch to begin" text are centred together as one group */
function splashTarget(vw, vh, hintHeight) {
  const s1 = Math.max(vw / G.W1, vh / G.H1);
  const h = Math.min(G.lg1.hf * G.H1 * s1, (vw * 0.7) / AR, vh * 0.46);
  const gap = Math.max(vh * 0.03, 16);
  const top = (vh - (h + gap + hintHeight)) / 2;
  return { logo: { cy: top + h / 2, h }, hintTop: top + h + gap };
}
export function computeLayout(vw, vh, dockHeight, hintHeight) {
  const portrait = vw / vh < 0.9;
  const cover = Math.max(vw / G.W0, vh / G.H0);
  let s0 = cover;
  if (portrait) {
    // keep carpet + cabinet fully in frame instead of cropping them
    const L = Math.min(G.car.l, 19);
    const span = (G.cab.l + G.cab.w - L) / 100;
    const fit = (0.94 * vw) / (G.W0 * span);
    s0 = Math.max(vw / G.W0, Math.min(cover, fit));
  }
  const bw = G.W0 * s0;
  const bh = G.H0 * s0;
  let left;
  let oy;
  if (portrait) {
    const mid = (Math.min(G.car.l, 19) + G.cab.l + G.cab.w) / 200;
    left = Math.min(0, Math.max(vw - bw, vw / 2 - mid * bw));
    oy =
      bh >= vh
        ? Math.min(0, Math.max(vh - bh, vh * 0.6 - G.fy * bh))
        : Math.max(0, Math.min(vh - bh, vh * 0.6 - G.fy * bh));
  } else {
    left = (vw - bw) / 2;
    oy = Math.min(0, Math.max(vh - bh, vh * 0.6 - G.fy * bh));
  }
  const Hu = Math.min(vh, vw * 0.8);
  /*
   * Wide view: the scene scales with the screen WIDTH but the buttons are placed by HEIGHT,
   * so on wide/short screens the rug could run under them. Keep a clear gap: first use the
   * free space at the bottom, then (if still needed) nudge the scene up.
   */
  let dockBottom = null;
  if (!portrait) {
    const minTop =
      oy +
      ((G.car.t + G.car.h) / 100) * bh +
      bw * 0.01 +
      Math.max(vh * 0.04, 20);
    dockBottom = Math.max(
      Math.max(vh * 0.045, 32),
      Math.min(Hu * 0.071, vh - dockHeight - minTop),
    );
    const dockTop = vh - dockBottom - dockHeight;
    const gap = minTop - dockTop;
    if (gap > 0) oy = Math.max(vh - bh, oy - gap);
  }
  /*
   * Small phones: the dock is tall (stacked buttons + cue), so the rug can end up under the tagline.
   * Raise the scene just enough to clear it, never by more than 12% of the screen.
   */
  if (portrait && vw <= 640 && dockHeight > 0) {
    const rugBottom = oy + ((G.car.t + G.car.h) / 100) * bh;
    const dockTop = vh - Math.max(Hu * 0.071, 32) - dockHeight;
    oy -= clamp(rugBottom + 16 - dockTop, 0, vh * 0.12);
  }
  const homeLogo = homeLogoTarget(vw, vh, portrait);
  const logoW = homeLogo.h * AR;
  const splash = splashTarget(vw, vh, hintHeight);
  return {
    vw,
    vh,
    portrait,
    Hu,
    u: bw / 100,
    scene: { left, top: oy, width: bw, height: bh, fit: oy + bh < vh - 1 || bh < vh - 1 },
    dockBottom,
    // soft cream halo hugging the logo
    halo: { x: vw / 2, y: homeLogo.cy, rx: logoW * 1.3, ry: homeLogo.h * 1.02 },
    homeLogo,
    splash: {
      logo: splash.logo,
      hintTop: splash.hintTop,
    },
  };
}
export { clamp };
