/**
 * Static configuration for the kiosk landing page.
 * Everything that was a "magic number" in the original HTML lives here.
 */
/** Files must live in /public/images (see public/images/README.md). */
export const ASSETS = {
  hall: "/images/hall-v2.webp", // your hall photo (converted from hall.png: 2.4 MB → ~0.2 MB)
  logo: "/images/logo.webp",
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
export const SPLASH_ASSETS = [
  ASSETS.logo,
  ...Object.values(FRAME_ASSETS.corner),
  FRAME_ASSETS.cap,
  ...Object.values(FRAME_ASSETS.side),
];
/** Hall artwork: the loading screen between splash and hall waits for these. */
export const HALL_ASSETS = [ASSETS.hall, ASSETS.carpet, ASSETS.cabinet, ...ASSETS.pillows];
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
/** The hall's entrance is over when the slowest cushion has landed and stopped bouncing:
 *  its delay + the 0.85 s flight (FL in useSceneEngine) + ~0.6 s of settling. Counted from the scene's start. */
export const SCENE_ANIMATION_MS = Math.round((Math.max(...PILLOWS.map((p) => p.d)) + 0.85 + 0.6) * 1000);
/** Timings (ms). */
export const TIMING = {
  /** splash → home automatically after this much inactivity. 0 = never: the visitor has to touch "touch to begin"
   *  (an automatic start made the loading screen appear by itself, e.g. while a slow network was still drawing the frame) */
  splashAutoMs: 0,
  /** home → splash after this much inactivity */
  homeIdleMs: 50_000,
  /** hide the mouse cursor after this much inactivity */
  cursorHideMs: 3_500,
  /** home scene starts its entrance animation this long after the phase switch */
  sceneStartDelayMs: 1_300,
  infoAutoHideMs: 10_000,
  toastMs: 2_200,
  keyboardFocusDelayMs: 1_400,
  fontsMaxWaitMs: 2_500,
  /** the first loading screen (logo + frame) never stays longer than this; long enough for a slow 3G connection */
  loaderMaxWaitMs: 40_000,
  /** the loading screen after the touch waits for the whole hall (backdrop included) up to this long, so a slow
   *  connection never opens the hall without its background; a broken image never blocks, only a very slow one */
  hallMaxWaitMs: 60_000,
  /** splash → hall: the loading screen shows at least this long… */
  enterMinMs: 800,
  /** …and stays this long after the switch, while the hall fades in behind it */
  enterCoverMs: 1_300,
};
