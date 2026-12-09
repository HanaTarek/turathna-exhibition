/**
 * Static configuration for the kiosk landing page.
 * Everything that was a "magic number" in the original HTML lives here.
 */
/** Files must live in /public/images (see public/images/README.md). */
export const ASSETS = {
  hall: "/images/hall-v2.webp", // your hall photo (converted from hall.png: 2.4 MB → ~0.2 MB)
  logo: "/images/logo-v2.webp",
  carpet: "/images/carpet.webp",
  cabinet: "/images/cabinet.webp",
  pillows: [
    "/images/pillow-0.webp", // front
    "/images/pillow-1.webp", // 3/4
    "/images/pillow-2.webp", // side
    "/images/pillow-3.webp", // edge
  ],
};
/** Pieces of the ornamental splash frame (see src/lib/frame.js). ~35 KB each instead of two big pictures. */
export const FRAME_ASSETS = {
  corner: {
    tl: "/images/frame/corner-tl.webp",
    tr: "/images/frame/corner-tr.webp",
    bl: "/images/frame/corner-bl.webp",
    br: "/images/frame/corner-br.webp",
  },
  cap: "/images/frame/cap.webp",
  side: { l: "/images/frame/side-l.webp", r: "/images/frame/side-r.webp" },
};
/** Splash artwork. */
const SPLASH_ASSETS = [
  ASSETS.logo,
  ...Object.values(FRAME_ASSETS.corner),
  FRAME_ASSETS.cap,
  ...Object.values(FRAME_ASSETS.side),
];
/**
 * What the FIRST loading screen waits for: the splash artwork only, so the attract screen opens fast.
 * The hall (photo, carpet, cabinet, cushions) is NOT in this list: <HomeScene/> starts loading it as soon as the
 * splash is up, and the kiosk only opens the hall once every one of those images is downloaded and decoded
 * (if the visitor touches earlier, the "touch to begin" prompt turns into a loading indicator meanwhile).
 */
export const PRELOAD_ASSETS = SPLASH_ASSETS;
/** Geometry copied from the original HTML (`G`). Boxes are % of the hall image. */
export const G = {
  W0: 1366, // hall image size (px)
  H0: 2048,
  W1: 200, // reference splash size – only used to size the splash logo (kept from the original)
  H1: 1024,
  car: { l: 22.7, t: 57.4, w: 54.9, h: 5.76 },
  cab: { l: 76.6, t: 49.3, w: 10.5, h: 14.3 },
  fy: 0.56,
  lg1: { hf: 0.41321118611378976 },
};
/** Logo width / height (logo.webp is 1000×1030). */
export const AR = 0.9709;
/* ------------------------------------------------------------------ */
/** Pulsing gold dots on the scene (position in % of the hall image). */
export const HOTSPOTS = [
  { x: 83.1, y: 55.7 }, // cabinet
  { x: 50.2, y: 60.3 }, // carpet
  { x: 25.5, y: 54.4 }, // pillows
];
/** Photographed angles of the pillow turntable, in degrees. */
export const PILLOW_FRAME_ANGLES = [0, 40, 65, 88];
export const PILLOWS = [
  // back bench
  { x: 40.4, y: 51.3, w: 4.1, a: 0, rz: 0, k: 0.5, d: 2.1, ph: 0.4, z: 1 },
  { x: 60.0, y: 51.3, w: 4.1, a: 0, rz: 0, k: 0.5, d: 2.25, ph: 1.6, z: 1 },
  // left bench, nearest on top
  { x: 28.2, y: 55.7, w: 6.4, a: 42, rz: -2, k: 0.5, d: 2.4, ph: 2.4, z: 1 },
  { x: 25.5, y: 56.6, w: 6.8, a: 42, rz: -2, k: 0.5, d: 2.55, ph: 1.2, z: 2 },
  { x: 22.8, y: 57.5, w: 7.2, a: 42, rz: -2, k: 0.5, d: 2.7, ph: 0, z: 3 },
];
/** Timings (ms). */
export const TIMING = {
  /** splash → home automatically after this much inactivity */
  splashAutoMs: 18_000,
  /** home → splash after this much inactivity */
  homeIdleMs: 50_000,
  /** hide the mouse cursor after this much inactivity */
  cursorHideMs: 3_500,
  /** home scene starts its entrance animation this long after the phase switch */
  sceneStartDelayMs: 1_300,
  infoAutoHideMs: 10_000,
  toastMs: 2_200,
  keyboardFocusDelayMs: 2_700,
  fontsMaxWaitMs: 2_500,
  /** the loading screen never stays longer than this */
  loaderMaxWaitMs: 12_000,
  /** after a touch, the splash waits for the hall photo at most this long (a kiosk must never hang), then opens anyway */
  hallMaxWaitMs: 30_000,
};
