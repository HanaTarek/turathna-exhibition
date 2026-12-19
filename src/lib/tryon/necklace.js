/**
 * Necklace fitting. Nothing to adjust by hand:
 *  1. the cut-out is MEASURED: the widest points of its upper part are the places that rest on the sides of the neck,
 *     and everything above them (the tips, the back of the chain) fades out, as if it went behind the neck
 *     (switched off by the "covered neck / hijab" button: over a scarf the whole chain is visible);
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
 *  8. the "covered neck" mode is switched on by itself when the colour under the chin is not skin (hijab, scarf, high
 *     collar). The button still overrides it either way.
 */
import { createProfile, headPose, irisPxPerMm, neckLooksCovered } from "./profile";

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
const DROP = 0.22; // face only: how far under the chin the sides rest (× face height). Was 0.3: too low.
const LIFT = 0.15; // shoulders found: the sides rest this far ABOVE the shoulder line (× shoulder width). Was 0.14.
const GAP_MIN = 0.08; // with the shoulders: never closer under the chin than this (× face height) …
const GAP_MAX = 0.46; // … and never lower than this. Was 0.55. The anchor is where the SIDES of the chain rest (mid-neck), not the pendant.
const HOLD_MS = 1500; // face lost (blur, fast movement, turned away): keep drawing for this long …
const FADE_AFTER_MS = 500; // … at full strength for this long, then fade out over the rest
const MIN_EYES = 0.04; // a face whose eye distance is under this share of the frame width is a bystander: ignored
const SWITCH = 1.4; // someone else takes over only when their face is this much bigger (closer to the camera)
const FRONTAL = { yaw: 18, pitch: 22 }; // degrees: the profile is only measured while the head faces the camera
const COVER_EVERY_MS = 250; // how often the colour under the chin is looked at
const COVER_ON = 0.7; // evidence (0..1) needed to switch the covered mode on …
const COVER_OFF = 0.3; // … and to switch it off again (the gap stops it flickering)

/** Face size from the EYES and the chin, which stay visible under a hijab (forehead, ears and cheeks do not). */
function measure(face) {
  return {
    w: dist(face[33], face[263]) * 1.5, // outer eye corners → face width (head turns do not change it: z is included)
    h: dist2(mid(face[33], face[263]), face[152]) * 1.45, // eye line → chin, seen from the camera: shrinks when the head goes down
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
  let data;
  try {
    data = g.getImageData(0, 0, W, H).data;
  } catch {
    // picture from another site: cannot measure
    return {
      art,
      full: art,
      cx: W / 2,
      sideY: H * 0.12,
      span: W * 0.9,
      bottom: H,
      bboxW: W * 0.9,
    };
  }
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
  if (bottom <= top)
    return {
      art,
      full: art,
      cx: W / 2,
      sideY: H * 0.12,
      span: W * 0.9,
      bottom: H,
      bboxW: W * 0.9,
    };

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

  // the whole piece, for a covered neck (hijab, scarf, high collar): nothing goes "behind the neck" there
  const full = document.createElement("canvas");
  full.width = W;
  full.height = H;
  full.getContext("2d").drawImage(art, 0, 0);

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
  return { art, full, cx: (left + right) / 2, sideY, span, bottom, bboxW: Math.max(1, maxX - minX + 1) };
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
  let coverScore = 0; // 0..1 evidence that the neck is covered
  let coveredAuto = false;
  let coverAt = -Infinity;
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
   * `fit.covered`: true / false = the visitor's choice, null / undefined = decided here from the colour under the chin.
   * `aux` (optional): `matrices` = the face model's head-pose matrices, `sample(x, y, r)` = [r, g, b] of a patch of the
   * camera picture (pixels), used to look for a covered neck.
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
      coverScore = 0;
      coveredAuto = false;
    }
    const fresh = picked ? picked.f.map(px) : null;
    const m = fresh ? measure(fresh) : null;

    // ---- the person: how big is one centimetre in this frame? ----
    let frontal = false;
    if (fresh) {
      const turn = headPose(aux.matrices?.[picked.i]?.data);
      frontal = !turn || (Math.abs(turn.yaw) < FRONTAL.yaw && Math.abs(turn.pitch) < FRONTAL.pitch);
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
      const lowest = chin.y + Math.max(m.h * GAP_MAX, (profile.neckCm ?? 0) * ppc);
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

    if (fresh && aux.sample && now - coverAt >= COVER_EVERY_MS) {
      coverAt = now;
      const r = Math.max(3, m.w * 0.04);
      const cheeks = [face[50], face[280]]
        .map((c) => aux.sample(c.x, c.y, r))
        .filter(Boolean);
      const neck = aux.sample(face[152].x, face[152].y + m.h * 0.22, r);
      const skin = cheeks.length
        ? [0, 1, 2].map((k) => cheeks.reduce((sum, c) => sum + c[k], 0) / cheeks.length)
        : null;
      const verdict = neckLooksCovered(skin, neck);
      if (verdict !== null) {
        coverScore = mix(coverScore, verdict ? 1 : 0, 0.25);
        if (coverScore > COVER_ON) coveredAuto = true;
        else if (coverScore < COVER_OFF) coveredAuto = false;
      }
    }

    const art = (fit.covered ?? coveredAuto) ? piece.full : piece.art;
    const scale = (at.w / piece.span) * (fit.size / 100);
    const y = at.y - (fit.up / 100) * H;
    ctx.save();
    ctx.globalAlpha = shown;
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
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = at.w * 0.04;
    ctx.shadowOffsetY = at.w * 0.025;
    ctx.drawImage(
      art,
      -piece.cx * scale,
      -piece.sideY * scale,
      art.width * scale,
      art.height * scale,
    );
    ctx.restore();
    return y + (piece.bottom - piece.sideY) * scale > H ? "back" : "ok";
  }

  /** what the engine decided on its own about the covered neck (the screen shows it on the button) */
  Object.defineProperty(draw, "covered", { get: () => coveredAuto });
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
