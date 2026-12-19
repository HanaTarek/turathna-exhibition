/**
 * The person profile: what the try-on learns about THIS visitor in the first second or two, in centimetres.
 *
 * Why centimetres: pixels change every time the visitor steps closer or leans back, centimetres do not. So the profile
 * stores sizes of the person (eye span, neck length, shoulder width) and each frame only needs one number to turn them
 * back into pixels: how many pixels one centimetre is RIGHT NOW (`pxPerCm`).
 *
 * Where the true size comes from: the iris. Its diameter is ~11.7 mm in almost every adult, and MediaPipe's face model
 * outputs its outline (landmarks 468-477). Measure the iris in pixels and you know the pixels per millimetre.
 * (The pose model's "world" coordinates are NOT a size: they sit at an average-body scale, so they give proportions only.)
 * Accuracy: a few percent after ~15 good frames. Everything here is pure maths: no DOM, so it can be unit-tested.
 */
export const IRIS_MM = 11.7;
export const EYE_SPAN_DEFAULT_CM = 9; // outer corner to outer corner of the eyes, an average adult: used until the iris has been measured

const LIMITS = { eye: [7, 11.5], neck: [3, 25], shoulder: [25, 65] }; // cm: anything outside is a bad measurement, not a person
const WINDOW = 60; // the last ~2 s of good frames: old posture is forgotten, a bad frame is outvoted
const MIN_EYE = 12; // samples before the measured eye span is fully trusted (blended in before that)
const MIN_BODY = 8; // samples before the neck / shoulders are used at all …
const FULL_BODY = 20; // … and fully trusted from here

const dist2 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/**
 * Pixels per millimetre from the iris of both eyes, or null when the frame can't be trusted (iris not found, eyes
 * disagree: blink, glare, extreme turn). `face` = the 478 landmarks in pixels.
 * The four points of an iris go round the circle, so the opposite ones (469/471, 470/472, 474/476, 475/477) are a
 * diameter. The longer of the two is used: a head turn only shortens the horizontal one.
 */
export function irisPxPerMm(face) {
  if (!face || face.length < 478) return null;
  const diameter = (a, b, c, d) =>
    Math.max(dist2(face[a], face[c]), dist2(face[b], face[d]));
  const right = diameter(469, 470, 471, 472);
  const left = diameter(474, 475, 476, 477);
  if (!(right > 2 && left > 2)) return null; // under 2 px: nothing to measure
  if (Math.min(right, left) / Math.max(right, left) < 0.7) return null;
  return (right + left) / 2 / IRIS_MM;
}

/**
 * Head turn from MediaPipe's facial transformation matrix (4x4, column-major) in degrees. Only the SIZE of the angles
 * matters here (is the head facing the camera?), so the handedness of the camera space does not.
 * R = Ry(yaw) · Rx(pitch) · Rz(roll)  →  r02 = sin(yaw)cos(pitch), r22 = cos(yaw)cos(pitch), r12 = -sin(pitch),
 * r10 = cos(pitch)sin(roll), r11 = cos(pitch)cos(roll).
 */
export function headPose(data) {
  if (!data || data.length < 16) return null;
  const r = (i, j) => data[j * 4 + i];
  const deg = 180 / Math.PI;
  return {
    yaw: Math.atan2(r(0, 2), r(2, 2)) * deg,
    pitch: Math.asin(clamp(-r(1, 2), -1, 1)) * deg,
    roll: Math.atan2(r(1, 0), r(1, 1)) * deg,
  };
}

/**
 * Is the neck under the chin covered (hijab, scarf, high collar)? Compares the COLOUR of a patch of neck with the colour
 * of the cheeks, as [r, g, b] (0-255). Only the hue is compared (chromaticity), so a shadow under the chin or a beard,
 * which are darker but still skin / hair coloured, do not count. Returns true / false, or null when it can't tell
 * (too dark to see a colour: black scarf, deep shadow, dark beard).
 * The neck counts as covered when its colour has moved at least about half way from the skin towards neutral grey,
 * or anywhere else (a coloured scarf).
 */
export function neckLooksCovered(skin, neck) {
  if (!skin || !neck) return null;
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum(neck) < 0.14 || lum(skin) < 0.12) return null;
  const chroma = ([r, g, b]) => {
    const sum = r + g + b || 1;
    return [r / sum, g / sum];
  };
  const [sr, sg] = chroma(skin);
  const [nr, ng] = chroma(neck);
  const apart = Math.hypot(sr - nr, sg - ng);
  const skinToGrey = Math.hypot(sr - 1 / 3, sg - 1 / 3);
  return apart > Math.max(0.035, 0.45 * skinToGrey);
}

export function createProfile() {
  let eye = []; // cm, outer eye corner to outer eye corner
  let neck = []; // cm, chin down to the shoulder line
  let shoulder = []; // cm, shoulder to shoulder
  const push = (list, v) => {
    list.push(v);
    if (list.length > WINDOW) list.shift();
  };
  const within = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

  return {
    reset() {
      eye = [];
      neck = [];
      shoulder = [];
    },
    /** This person's eye span in cm: the average adult's until the iris has been measured, then blended towards the measurement. */
    get eyeSpanCm() {
      return eye.length
        ? mix(EYE_SPAN_DEFAULT_CM, median(eye), Math.min(1, eye.length / MIN_EYE))
        : EYE_SPAN_DEFAULT_CM;
    },
    /** null until measured */
    get neckCm() {
      return neck.length >= MIN_BODY ? median(neck) : null;
    },
    get shoulderCm() {
      return shoulder.length >= MIN_BODY ? median(shoulder) : null;
    },
    /** 0..1: how much to trust neckCm / shoulderCm (so the fit changes smoothly instead of jumping when they arrive) */
    get bodyConfidence() {
      return clamp((neck.length - MIN_BODY) / (FULL_BODY - MIN_BODY), 0, 1);
    },
    /**
     * One frame of the face. `eyeSpanPx` = outer eye corner to outer eye corner in pixels, `pxPerMm` from irisPxPerMm.
     * Call it only while the head faces the camera.
     */
    addFace(eyeSpanPx, pxPerMm) {
      if (!pxPerMm) return;
      const cm = eyeSpanPx / (pxPerMm * 10);
      if (within(cm, LIMITS.eye)) push(eye, cm);
    },
    /** One frame of the body: chin → shoulder line and shoulder width in pixels, `pxPerCm` of this frame. */
    addBody(neckPx, shoulderPx, pxPerCm) {
      if (!(pxPerCm > 0)) return;
      const n = neckPx / pxPerCm;
      const s = shoulderPx / pxPerCm;
      if (within(n, LIMITS.neck) && within(s, LIMITS.shoulder)) {
        push(neck, n);
        push(shoulder, s);
      }
    },
    /**
     * Where the necklace's neck line is for THIS person when the shoulders are NOT in view: the chin plus the measured
     * neck length, minus `lift` (a share of the shoulder width: the necklace rests above the shoulder line).
     * Returns the y in pixels, or null while the neck has not been measured.
     */
    neckBase(chinY, pxPerCm, lift) {
      const n = this.neckCm;
      const s = this.shoulderCm;
      if (n === null || s === null) return null;
      return chinY + (n - lift * s) * pxPerCm;
    },
  };
}
