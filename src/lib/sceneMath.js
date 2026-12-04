/** Small pure helpers used by the 3D scene engine. */
/** Damped wobble after a tap. `since` = ms since the tap. */
export function tapWobble(sinceMs) {
  const q = sinceMs / 1100;
  return q >= 0 && q < 1 ? Math.exp(-4 * q) * Math.sin(q * 9.42) : 0;
}
/** Back-ease (kept from the original; currently unused but handy for tweaks). */
export function easeBack(x) {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
}
/**
 * Pillow turntable: 4 photographed angles cross-faded by view angle.
 * One photo at a time; cross-fade only in a narrow window around each boundary.
 */
export function setPillowAngle(handles, angle) {
  const m = Math.min(88, Math.abs(angle));
  const B = [20, 52.5, 76.5];
  let i = 0;
  while (i < 3 && m > B[i] + 4) i++;
  let up = -1;
  let w = 0;
  if (i < 3 && m > B[i] - 4) {
    up = i + 1;
    w = (m - (B[i] - 4)) / 8;
  }
  handles.frames.forEach((f, j) => {
    f.style.opacity = String(j === i ? 1 : j === up ? w : 0);
  });
  handles.pf.style.transform = angle < 0 ? "scaleX(-1)" : "";
}
