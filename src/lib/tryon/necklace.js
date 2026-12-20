/**
 * Necklace fitting. Nothing to adjust by hand:
 *  1. the cut-out is MEASURED: the widest points of its upper part are the places that rest on the sides of the neck,
 *     and everything above them (the tips, the back of the chain) fades out, as if it went behind the neck;
 *  2. ONE person is chosen when several stand in front of the camera (the closest one, and the camera sticks to them),
 *     and only the shoulders that belong to that face are used;
 *  3. the neck is found from the shoulders first and the face second, so the piece stays on the body when the head
 *     moves or tilts down;
 *  4. when the face is lost for a moment (fast movement, blur) the piece keeps following the shoulders, then fades out
 *     instead of vanishing;
 *  5. the chin is drawn in front of it, and a One Euro filter removes shaking without making it lag;
 *  6. REAL SIZE: the piece is drawn at its real width in centimetres (the Studio's "width" field), and one centimetre
 *     is measured from the visitor's own iris (profile.js), so a 12 cm necklace is 12 cm on a child and on a tall adult,
 *     close to the camera and far from it;
 *  7. PERSON PROFILE: in the first second the neck length and shoulder width of THIS visitor are measured in cm
 *     (profile.js). With the shoulders out of view the neck line comes from that measured neck, not from a fixed share
 *     of the face height;
 *  8. REALISM: the edges of the cut-out are softened, the piece is darkened / tinted to the light of the room (a cached,
 *     pre-shadowed sprite, so it costs one drawImage per frame), it carries a contact shadow, and it narrows when the
 *     head turns.
 */
import { createProfile, headPose, irisPxPerMm } from "./profile";

const dist = (a, b) =>
  Math.hypot(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));
const dist2 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const slope = (a, b) => {
  const [l, r] = a.x < b.x ? [a, b] : [b, a];
  return Math.atan2(r.y - l.y, r.x - l.x);
};
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109,
];

/* ---- fit constants. Lengths are in "face heights", "face widths" or "shoulder widths"; tune them here. ---- */
const WIDTH = 0.86; // necklace width ÷ face width
// Where the SIDES of the chain rest (not the pendant). The piece hangs from there, so these two numbers decide how high or
// low the whole necklace sits. Lower number for LIFT / higher number for DROP = the necklace sits LOWER.
const DROP = 0.36; // face only (shoulders out of view): how far under the chin the sides rest (× face height). Was 0.22: too high.
const LIFT = 0.08; // shoulders found: the sides rest this far ABOVE the shoulder line (× shoulder width). Was 0.15: too high.
const GAP_MIN = 0.08; // with the shoulders: never closer under the chin than this (× face height) …
const GAP_MAX = 0.52; // … and never lower than this (the visitor's own measured neck can still allow lower).
const HOLD_MS = 1500; // face lost (blur, fast movement, turned away): keep drawing for this long …
const FADE_AFTER_MS = 500; // … at full strength for this long, then fade out over the rest
const MIN_EYES = 0.04; // a face whose eye distance is under this share of the frame width is a bystander: ignored
const SWITCH = 1.4; // someone else takes over only when their face is this much bigger (closer to the camera)
const FRONTAL = { yaw: 18, pitch: 22 }; // degrees: the profile is only measured while the head faces the camera

/** Tuning aid: open the page with ?tryondebug (or set window.__TRYON_DEBUG = true) to draw guide lines on the try-on. */
const debugOn = () =>
  typeof window !== "undefined" &&
  (window.__TRYON_DEBUG === true ||
    /[?&]tryondebug\b/.test(window.location.search));

/** Face size from the EYES and the chin, which stay visible under a hijab (forehead, ears and cheeks do not). */
function measure(face) {
  return {
    w: dist(face[33], face[263]) * 1.5, // outer eye corners → face width (head turns do not change it: z is included)
    h: dist2(mid(face[33], face[263]), face[152]) * 1.45, // eye line → chin, seen from the camera: shrinks when the head goes down
  };
}

/**
 * Softens the hard edge a background remover leaves: the alpha channel is blurred by one pixel (3 × 3 box, in two
 * passes). One pixel only, so thin chain links keep their body. The colours are not touched.
 */
function softenEdges(data, W, H) {
  const n = W * H;
  const a = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) a[i] = data[i * 4 + 3];
  const tmp = new Uint8ClampedArray(n);
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const l = a[row + (x ? x - 1 : x)];
      const r = a[row + (x < W - 1 ? x + 1 : x)];
      tmp[row + x] = (l + a[row + x] + r) / 3;
    }
  }
  for (let y = 0; y < H; y++) {
    const up = (y ? y - 1 : y) * W;
    const down = (y < H - 1 ? y + 1 : y) * W;
    const row = y * W;
    for (let x = 0; x < W; x++)
      data[(row + x) * 4 + 3] =
        (tmp[up + x] + tmp[row + x] + tmp[down + x]) / 3;
  }
}

// A canvas shadow can be had without its object: draw the object far outside the canvas and shift its shadow back.
const FAR = 4000;

/**
 * The shadow of the piece on the skin, drawn once: a tight dark one where it touches, and a wide soft one below it.
 * Returns a canvas with a margin of `pad` pixels around the piece, so the shadow is not cut off.
 */
function makeShadow(art, span, pad) {
  const c = document.createElement("canvas");
  c.width = art.width + 2 * pad;
  c.height = art.height + 2 * pad;
  const g = c.getContext("2d");
  for (const [dy, blur, alpha] of [
    [0.03, 0.06, 0.24], // soft, spread: the piece hangs a little above the skin
    [0.008, 0.012, 0.38], // tight: where it touches the skin
  ]) {
    g.shadowColor = `rgba(25, 12, 8, ${alpha})`;
    g.shadowBlur = span * blur;
    g.shadowOffsetX = FAR;
    g.shadowOffsetY = span * dy;
    g.drawImage(art, pad - FAR, pad);
  }
  return c;
}

/**
 * The piece as it is drawn: its shadow, then the piece itself, darkened and tinted to the room's light.
 * `source-atop` is used (not multiply): it changes colours only where the piece is, and leaves the soft alpha edge alone,
 * so no light fringe appears around the chain.
 */
function makeSprite(piece, [gain, tr, tg, tb, ta]) {
  const { art, shadow, pad } = piece;
  const c = document.createElement("canvas");
  c.width = shadow.width;
  c.height = shadow.height;
  const g = c.getContext("2d");
  g.drawImage(shadow, 0, 0);
  if (gain >= 1 && ta <= 0) {
    g.drawImage(art, pad, pad);
    return c;
  }
  const lit = document.createElement("canvas");
  lit.width = art.width;
  lit.height = art.height;
  const l = lit.getContext("2d");
  l.drawImage(art, 0, 0);
  l.globalCompositeOperation = "source-atop";
  if (ta > 0) {
    l.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${ta})`; // a little of the room's colour …
    l.fillRect(0, 0, lit.width, lit.height);
  }
  if (gain < 1) {
    l.fillStyle = `rgba(0, 0, 0, ${1 - gain})`; // … and less of its brightness
    l.fillRect(0, 0, lit.width, lit.height);
  }
  g.drawImage(lit, pad, pad);
  return c;
}

/**
 * From the average colour of the camera picture: [gain, r, g, b, alpha] = how much to darken the piece, and the colour
 * (and strength, at most 12%) of the tint to lay over it.
 */
function lightOf([r, g, b]) {
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  // a product photo is lit for a bright room: darker rooms darken the piece, bright rooms leave it as it is
  const gain = clamp(0.6 + lum * 0.8, 0.62, 1);
  const mean = (r + g + b) / 3 || 1;
  const cast = Math.max(
    Math.abs(r / mean - 1),
    Math.abs(g / mean - 1),
    Math.abs(b / mean - 1),
  );
  const k = 128 / (lum * 255 || 1); // the room's colour at a middle brightness, so the tint changes hue, not lightness
  const [tr, tg, tb] = [r, g, b].map((v) => clamp(v * k, 0, 255));
  return [gain, tr, tg, tb, clamp(cast * 0.5, 0, 0.12)];
}

/** A piece whose pixels cannot be measured (picture from another site, or empty): sized by guesses, still shadowed. */
function plain(art, W, H) {
  const pad = Math.round(Math.max(W, H) * 0.1);
  return {
    art,
    shadow: makeShadow(art, W * 0.9, pad),
    pad,
    cx: W / 2,
    sideY: H * 0.12,
    span: W * 0.9,
    bottom: H,
    bboxW: W * 0.9,
  };
}

export function prepareNecklace(picture) {
  const k = Math.min(
    1,
    1000 / Math.max(picture.naturalWidth, picture.naturalHeight),
  );
  const art = document.createElement("canvas");
  const W = (art.width = Math.round(picture.naturalWidth * k));
  const H = (art.height = Math.round(picture.naturalHeight * k));
  const g = art.getContext("2d", { willReadFrequently: true });
  g.drawImage(picture, 0, 0, W, H);
  let image;
  let data;
  try {
    image = g.getImageData(0, 0, W, H);
    data = image.data;
  } catch {
    // picture from another site: cannot measure
    return plain(art, W, H);
  }
  softenEdges(data, W, H);
  g.putImageData(image, 0, 0);
  const solid = (x, y) => data[(y * W + x) * 4 + 3] > 60;
  let top = H;
  let bottom = 0;
  let minX = W;
  let maxX = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (solid(x, y)) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
      }
  if (bottom <= top) return plain(art, W, H);

  if (debugOn() && top <= 1)
    console.info(
      "[try-on] the cut-out touches the top edge of its picture: the chain was cropped where it goes up behind the neck",
    );
  const rows = [];
  for (let y = top; y <= top + (bottom - top) * 0.4; y++) {
    let l = 0;
    while (l < W && !solid(l, y)) l++;
    if (l === W) continue;
    let r = W - 1;
    while (!solid(r, y)) r--;
    rows.push({ y, l, r });
  }
  const left = Math.min(...rows.map((o) => o.l));
  const right = Math.max(...rows.map((o) => o.r));
  const span = right - left || 1;
  const average = (list) => list.reduce((s, o) => s + o.y, 0) / list.length;
  const sideY =
    (average(rows.filter((o) => o.l <= left + span * 0.02)) +
      average(rows.filter((o) => o.r >= right - span * 0.02))) /
    2;

  // fade out what would be behind the neck
  const fade = g.createLinearGradient(
    0,
    sideY - span * 0.14,
    0,
    sideY + span * 0.02,
  );
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(0, 0, W, H);
  // bboxW = the whole cut-out from its leftmost to its rightmost point: the width the Studio's "width (cm)" talks about
  const pad = Math.round(Math.max(W, H) * 0.1);
  const shadow = makeShadow(art, span, pad);
  return {
    art,
    shadow,
    pad,
    cx: (left + right) / 2,
    sideY,
    span,
    bottom,
    bboxW: Math.max(1, maxX - minX + 1),
  };
}

/** One Euro filter: strong smoothing when still, almost none when moving fast. */
function oneEuro(minCutoff, beta) {
  let value;
  let speed = 0;
  let time;
  const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (next, now) => {
    if (value === undefined || now - time > 500) {
      value = next;
      speed = 0;
    } else {
      const dt = Math.max(0.001, (now - time) / 1000);
      speed = mix(speed, (next - value) / dt, alpha(1, dt));
      value = mix(value, next, alpha(minCutoff + beta * Math.abs(speed), dt));
    }
    time = now;
    return value;
  };
}

/**
 * `widthCm` = the real width of the piece in the cut-out (Studio field). Without it the piece is sized from the
 * visitor's face, as before.
 */
export function createNecklace(picture, { widthCm = null } = {}) {
  const piece = prepareNecklace(picture);
  const profile = createProfile();
  let ppc = null; // pixels per centimetre in the last frame (debugging / tests)
  // x / y follow a bit tighter than before (beta 0.02 → 0.04): less lag while the visitor moves
  const smooth = {
    x: oneEuro(1, 0.04),
    y: oneEuro(1, 0.04),
    w: oneEuro(0.6, 0.01),
    a: oneEuro(0.8, 0.5),
  };
  let shoulders = null; // { x, y, w, a, now } of the person we follow
  let rel = null; // where the necklace sits relative to those shoulders (× shoulder width): used while the face is lost
  let at = null; // smoothed position { x, y, w, a }
  let face = null; // last face points of the person we follow, in pixels
  let faceShoulders = null; // where the shoulders were when `face` was measured
  let seenAt = 0;
  let lock = null; // the person we follow: { x, y, size, at } (nose position and eye distance, in pixels)
  let shown = 0; // 0..1, how visible the piece is (fades in on arrival and out on loss)
  let lastNow = null;
  let yaw = 0; // degrees the head is turned (smoothed): the piece narrows with it
  let light = null; // smoothed [gain, r, g, b, alpha] of the room's light (see lightOf)
  const sprites = new Map(); // the piece for each quantised light, so a frame costs one drawImage
  const spriteFor = (l) => {
    // quantised, so small changes in the room's light reuse the same sprite
    const q = [
      Math.round(l[0] * 25) / 25,
      Math.round(l[1] / 8) * 8,
      Math.round(l[2] / 8) * 8,
      Math.round(l[3] / 8) * 8,
      Math.round(l[4] * 50) / 50,
    ];
    const key = q.join("|");
    let sprite = sprites.get(key);
    if (!sprite) {
      if (sprites.size > 40) sprites.clear();
      sprite = makeSprite(piece, q);
      sprites.set(key, sprite);
    }
    return sprite;
  };

  /** Picks the one face to dress. Closest wins, and we stay with that person unless someone else is clearly closer. */
  function choose(faces, W, H, now) {
    const items = [];
    (faces ?? []).forEach((f, i) => {
      // `i` = this face's place in MediaPipe's list: its head-pose matrix has the same place in the matrices list
      const size = Math.hypot(
        (f[263].x - f[33].x) * W,
        (f[263].y - f[33].y) * H,
      );
      if (size >= W * MIN_EYES)
        items.push({ f, i, size, x: f[1].x * W, y: f[1].y * H });
    });
    if (!items.length) return null;
    const biggest = items.reduce((a, b) => (b.size > a.size ? b : a));
    let pick = biggest;
    let same = false; // still the person we were following (so what we learned about them still applies)
    if (lock && now - lock.at < HOLD_MS) {
      const near = items
        .map((it) => ({ it, d: Math.hypot(it.x - lock.x, it.y - lock.y) }))
        .sort((a, b) => a.d - b.d)[0];
      if (near.d < lock.size * 4) {
        same = true;
        if (!(biggest.size > near.it.size * SWITCH)) pick = near.it;
        else same = false;
      }
    }
    lock = { x: pick.x, y: pick.y, size: pick.size, at: now };
    return { f: pick.f, i: pick.i, same };
  }

  const shouldersOf = (b, W, H) => {
    const [a, c] = [b[11], b[12]].map((p) => ({
      x: p.x * W,
      y: p.y * H,
      visibility: p.visibility,
    }));
    if (Math.min(a.visibility ?? 1, c.visibility ?? 1) <= 0.5) return null;
    return {
      x: (a.x + c.x) / 2,
      y: (a.y + c.y) / 2,
      w: dist2(a, c),
      a: slope(a, c),
    };
  };

  /** Of all the bodies in view, the one that belongs to this face: shoulders under the head, a sensible width. */
  function ownBody(bodies, noseX, chinY, m, W, H) {
    let best = null;
    let bestDx = m.w * 1.4;
    for (const b of bodies) {
      const s = shouldersOf(b, W, H);
      if (!s || s.w < m.w * 1.4 || s.w > m.w * 5) continue; // too narrow / too wide for this head: someone else's
      if (s.y < chinY - m.h * 0.4) continue; // shoulders above the chin
      const dx = Math.abs(s.x - noseX);
      if (dx < bestDx) {
        bestDx = dx;
        best = s;
      }
    }
    return best;
  }

  /** No face this frame: keep to the shoulders we already follow. */
  function followBody(bodies, W, H) {
    if (!shoulders) return null;
    let best = null;
    let bestD = shoulders.w * 0.8;
    for (const b of bodies) {
      const s = shouldersOf(b, W, H);
      if (!s) continue;
      const d = Math.hypot(s.x - shoulders.x, s.y - shoulders.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  /**
   * Draws one camera frame. `faces` / `bodies` are the lists of people MediaPipe found (landmarks 0..1; a person is an
   * array of points). `bodies` is undefined on frames where the bodies were not measured.
   * `aux` (optional): `matrices` = the face model's head-pose matrices.
   * Returns "ok", "back" (too close) or "lost".
   */
  function draw(ctx, faces, bodies, W, H, fit, now, aux = {}) {
    const px = (p) => ({
      x: p.x * W,
      y: p.y * H,
      z: (p.z ?? 0) * W,
      visibility: p.visibility,
    });
    const dt = lastNow === null ? 0 : now - lastNow;
    lastNow = now;

    const picked = choose(faces, W, H, now);
    if (picked && !picked.same) {
      // somebody new in front of the camera: forget the last person's measurements
      profile.reset();
      yaw = 0;
    }
    const fresh = picked ? picked.f.map(px) : null;
    const m = fresh ? measure(fresh) : null;

    // ---- the person: how big is one centimetre in this frame? ----
    let frontal = false;
    if (fresh) {
      const turn = headPose(aux.matrices?.[picked.i]?.data);
      if (turn) yaw = mix(yaw, turn.yaw, 0.3);
      frontal =
        !turn ||
        (Math.abs(turn.yaw) < FRONTAL.yaw &&
          Math.abs(turn.pitch) < FRONTAL.pitch);
      const eyeSpan = dist(fresh[33], fresh[263]);
      if (frontal) profile.addFace(eyeSpan, irisPxPerMm(fresh));
      ppc = eyeSpan / profile.eyeSpanCm;
    }

    if (bodies) {
      const own = fresh
        ? ownBody(bodies, fresh[1].x, fresh[152].y, m, W, H)
        : followBody(bodies, W, H);
      if (own) {
        shoulders = { ...own, now };
        if (fresh && frontal) profile.addBody(own.y - fresh[152].y, own.w, ppc);
      }
    }
    const s = shoulders && now - shoulders.now < 1000 ? shoulders : null;

    let target;
    if (fresh) {
      face = fresh;
      seenAt = now;
      faceShoulders = s ? { x: s.x, y: s.y } : null;
      const chin = face[152];
      // the middle of the jaw is closer to the neck than the tip of the chin when the head turns
      let x = (chin.x + (face[172].x + face[397].x) / 2) / 2;
      let y = chin.y + m.h * DROP;
      // never right under the jaw, never lower than the visitor's own neck allows: the lowest allowed point grows with
      // the measured neck, so a long neck is not squashed by the fixed limit
      const highest = chin.y + m.h * GAP_MIN;
      const lowest =
        chin.y + Math.max(m.h * GAP_MAX, (profile.neckCm ?? 0) * ppc);
      // shoulders out of view: use the neck length measured on THIS visitor (shorter neck → higher, longer → lower)
      const measured = profile.neckBase(chin.y, ppc, LIFT);
      if (measured !== null)
        y = mix(y, clamp(measured, highest, lowest), profile.bodyConfidence);
      let a = slope(face[33], face[263]) * 0.35;
      if (s) {
        // the shoulders decide the height: a short neck or a lowered head brings the chin close to them, and the
        // necklace must come up with it. The chin only keeps the piece from riding up under the jaw or sliding down.
        y = clamp(s.y - s.w * LIFT, highest, lowest);
        x = mix(x, s.x, 0.5);
        a = s.a;
      }
      // width: the piece's real width in cm × pixels per cm (the piece's measured `span` is a bit narrower than its
      // whole cut-out, hence the ratio). Without a real width: a share of the face width, as before.
      const w = widthCm
        ? widthCm * ppc * (piece.span / piece.bboxW)
        : m.w * WIDTH;
      target = { x, y, w, a };
      if (s)
        rel = {
          dx: (target.x - s.x) / s.w,
          dy: (target.y - s.y) / s.w,
          w: target.w / s.w,
        };
    } else {
      const age = now - seenAt;
      if (!at || !face || age > HOLD_MS) {
        at = null;
        shown = 0;
        return "lost";
      }
      // face gone for a moment: ride on the shoulders if we have them, otherwise stay where we were
      if (s && rel)
        target = {
          x: s.x + rel.dx * s.w,
          y: s.y + rel.dy * s.w,
          w: rel.w * s.w,
          a: s.a,
        };
    }
    if (target)
      at = {
        x: smooth.x(target.x, now),
        y: smooth.y(target.y, now),
        w: smooth.w(target.w, now),
        a: smooth.a(target.a, now),
      };

    // visibility: fade in over 150 ms when someone arrives, fade out when the face has been gone for a while
    const wanted = fresh
      ? 1
      : clamp(
          1 - (now - seenAt - FADE_AFTER_MS) / (HOLD_MS - FADE_AFTER_MS),
          0,
          1,
        );
    shown = wanted > shown ? Math.min(wanted, shown + dt / 150) : wanted;

    // the last known face outline, moved along with the shoulders while the face itself is missing
    let ox = 0;
    let oy = 0;
    if (!fresh && s && faceShoulders) {
      ox = s.x - faceShoulders.x;
      oy = s.y - faceShoulders.y;
    }

    // the room's light: measured a few times a second by the screen (aux.ambient), eased in so it never flickers
    const room = aux.ambient?.(now);
    if (room) {
      const target = lightOf(room);
      const k = 1 - Math.exp(-dt / 500);
      light = light ? light.map((v, i) => mix(v, target[i], k)) : target;
    }
    const sprite = spriteFor(light ?? [1, 128, 128, 128, 0]);
    const scale = (at.w / piece.span) * (fit.size / 100);
    const y = at.y - (fit.up / 100) * H;
    // a head turned away makes the piece narrower, like a real one seen from the side (45° turn → about 3/4 as wide)
    const squeeze = clamp(
      Math.cos((Math.abs(yaw) * 0.9 * Math.PI) / 180),
      0.6,
      1,
    );
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.beginPath(); // everything except the face, so the chin stays in front
    ctx.rect(0, 0, W, H);
    OVAL.forEach((i, n) =>
      n
        ? ctx.lineTo(face[i].x + ox, face[i].y + oy)
        : ctx.moveTo(face[i].x + ox, face[i].y + oy),
    );
    ctx.closePath();
    ctx.clip("evenodd");
    ctx.translate(at.x, y);
    ctx.rotate(at.a);
    ctx.scale(squeeze, 1);
    ctx.drawImage(
      sprite,
      -(piece.cx + piece.pad) * scale,
      -(piece.sideY + piece.pad) * scale,
      sprite.width * scale,
      sprite.height * scale,
    );
    ctx.restore();
    if (debugOn()) {
      // green = shoulder line (only while the shoulders are used), blue = chin, red = where the sides of the chain rest
      ctx.save();
      ctx.lineWidth = 2;
      const line = (at, color) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, at);
        ctx.lineTo(W, at);
        ctx.stroke();
      };
      if (s) line(s.y, "#22c55e");
      line(face[152].y + oy, "#3b82f6");
      line(y, "#ef4444");
      ctx.restore();
    }
    return y + (piece.bottom - piece.sideY) * scale > H ? "back" : "ok";
  }

  /** for tests and debugging: what the profile knows and how big one centimetre was in the last frame */
  Object.defineProperty(draw, "debug", {
    get: () => ({
      pxPerCm: ppc,
      at,
      eyeSpanCm: profile.eyeSpanCm,
      neckCm: profile.neckCm,
      shoulderCm: profile.shoulderCm,
      confidence: profile.bodyConfidence,
    }),
  });
  return draw;
}
