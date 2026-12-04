/**
 * Geometry of the ornamental splash frame, built from 7 small pieces:
 *   4 corners · 2 centre caps (top + bottom) · 2 side strips (repeated to fill the gap)
 *
 * One algorithm covers every screen:
 *   - corners always meet in the middle (each is half the screen wide), so the frame grows
 *     and shrinks with the screen;
 *   - on tall screens there is a lot of vertical room → the side strips fill it;
 *   - on 16:9 screens the corners already touch top-to-bottom → no side strips are needed.
 *
 * Everything returned is in CSS px. Source sizes are the natural size of each PNG/WebP.
 */
export const PIECE = {
  /** the cap artwork is not centred in its canvas (opaque pixels span x 52…502 of 508) → shift to compensate */
  capShift: (277 - 254) / 508,
  corner: { w: 852, h: 475 },
  cap: { w: 508, h: 275 },
  side: { w: 216, h: 1024 },
};

/**
 * Fixed scale of side-l / side-r (1 = the picture's own size, which shows ~2 waves per 500px of height).
 * Bigger number = wider side ornament and fewer, bolder curves. Same on every screen.
 */
export const SIDE_SCALE = 0.8;
/** How far the side strips continue UNDER the corners (fraction of the corner height), so the join is hidden. */
const SIDE_TUCK = 0.4;

/**
 * @param {{ scale?: number }} [opts] scale < 1 → slimmer frame (corners, side strips and caps shrink together),
 *   leaving more room for content. 1 = the original full-screen splash frame.
 */
export function computeFrame(vw, vh, { scale = 1 } = {}) {
  const aspect = vw / vh;

  // how "tall" the screen is: 0 on landscape/square … 1 on phone-like tall screens
  const tallness = Math.min(1, Math.max(0, (1.2 - aspect) / 0.6));

  // corner: half the screen wide on landscape (they just meet in the middle). On tall screens they grow
  // up to 1.3× wider – they overlap slightly at the centre, where the caps hide the join – and get taller too.
  const cw = Math.ceil((vw / 2) * (1 + tallness * 0.3) * scale) + 1;
  const naturalH = (cw * PIECE.corner.h) / PIECE.corner.w;
  const tallBoost = 1 + tallness * 0.35;
  let ch = Math.min(naturalH * tallBoost, vh / 2);
  if (scale < 1) ch = Math.min(ch, (cw * PIECE.corner.h) / PIECE.corner.w * (1 + tallness * 0.15));
  // top and bottom corners (almost) touching – e.g. 1170×696, 16:9, ultrawide? Then let them meet and
  // show NO side strips. Raise TOUCH to keep the strips hidden on less-wide screens, lower it to show them sooner.
  const TOUCH = 0.14; // = max free gap between the corners, as a fraction of the screen height
  if (vh - ch * 2 < vh * TOUCH) ch = vh / 2;

  const sx = cw / PIECE.corner.w;
  const sy = ch / PIECE.corner.h;
  const s = (sx + sy) / 2;

  // Side strips: ONE fixed size on every screen. They run from under the top corners to under the bottom
  // corners (the corners are drawn on top), are CROPPED – never squashed – to fit, and are not rendered at all
  // (count = 0) once the corners touch each other.
  const free = vh - ch * 2; // free space between the top and bottom corners (0 when they touch)
  const tuck = ch * SIDE_TUCK;
  const sideH = free + tuck * 2;
  const sideScale = SIDE_SCALE * Math.max(scale, 0.5);
  const sideW = PIECE.side.w * sideScale;
  const tileH = PIECE.side.h * sideScale;
  let sideCount = free > 1 ? Math.ceil(sideH / tileH) + 1 : 0;
  if (sideCount > 0 && sideCount % 2 === 0) sideCount += 1; // odd → the middle tile is centred, crop is symmetric

  // centre caps hide the seam between the two corners
  const capScale = s * 0.95;
  const capW = PIECE.cap.w * capScale;
  const capH = PIECE.cap.h * capScale;

  return {
    corner: { w: cw, h: ch },
    side: { w: sideW, top: ch - tuck, h: sideH, tileH, count: sideCount },
    cap: { w: capW, h: capH, left: -capW / 2 - capW * PIECE.capShift },
  };
}
