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
  const gap = -h * 0.14; // logo.webp has empty space under the artwork: pull the name up to it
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
  const homeLogo = homeLogoTarget(vw, vh, portrait);

  /*
   * The rug must ALWAYS be visible: it gets its own band between the tagline and the dock.
   * 1. if the band is too short for the rug, make the logo a bit smaller;
   * 2. then slide the whole hall up or down until the rug sits inside the band.
   */
  const rugTop = (G.car.t / 100) * bh;
  const rugH = (G.car.h / 100) * bh;
  let dockBottom = null;
  if (dockHeight > 0) {
    // same value the CSS uses for .dock { bottom }
    let bottom = Math.max(portrait && vw > 640 ? vh * 0.09 : Hu * 0.071, 32);
    if (!portrait) {
      // short wide screens: lower the dock first, to free some room
      bottom = Math.max(vh * 0.045, 32);
      dockBottom = bottom;
    }
    const gap = Math.max(vh * 0.012, 8);
    const bandBottom = vh - bottom - dockHeight - gap;
    // where the tagline ends (see <HomeScene/> and .home-line)
    const fontSize =
      portrait && vw > 640
        ? Math.max(vw * 0.036, 18)
        : Math.max(Hu * 0.032, 17);
    const lineH = fontSize * 1.4 * (vw < 400 ? 2 : 1);
    const bandTop = () => homeLogo.cy + homeLogo.h * 0.29 + lineH + gap;

    const minLogo = Math.min(homeLogo.h, vh * 0.18);
    while (bandBottom - bandTop() < rugH && homeLogo.h > minLogo) {
      homeLogo.h = Math.max(minLogo, homeLogo.h - 4);
      homeLogo.cy = Math.max(
        vh * (portrait ? 0.16 : 0.14),
        homeLogo.h / 2 + vh * 0.02,
      );
    }

    // if it still does not fit, the dock wins: the rug stays above it
    const lowest = bandBottom - rugH - rugTop;
    const highest = bandTop() - rugTop;
    oy = Math.min(lowest, Math.max(highest, oy));
  }
  const logoW = homeLogo.h * AR;
  const splash = splashTarget(vw, vh, hintHeight);
  return {
    vw,
    vh,
    portrait,
    Hu,
    u: bw / 100,
    scene: {
      left,
      top: oy,
      width: bw,
      height: bh,
      fit: oy + bh < vh - 1 || bh < vh - 1,
    },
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
