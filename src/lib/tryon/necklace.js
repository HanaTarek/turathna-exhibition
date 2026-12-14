/**
 * Necklace fitting. Nothing to adjust by hand:
 *  1. the cut-out is MEASURED: the widest points of its upper part are the places that rest on the sides of the neck,
 *     and everything above them (the tips, the back of the chain) fades out, as if it went behind the neck;
 *  2. the neck is found from the face AND the shoulders, so the piece stays on the body when the head moves;
 *  3. the chin is drawn in front of it, and a One Euro filter removes shaking without making it lag.
 */
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));
const slope = (a, b) => {
  const [l, r] = a.x < b.x ? [a, b] : [b, a];
  return Math.atan2(r.y - l.y, r.x - l.x);
};
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
  150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

/** How wide the necklace is compared with the face, and how far under the chin its sides rest (× face height). */
const WIDTH = 0.86;
const DROP = 0.3;

export function prepareNecklace(picture) {
  const k = Math.min(1, 1000 / Math.max(picture.naturalWidth, picture.naturalHeight));
  const art = document.createElement("canvas");
  const W = (art.width = Math.round(picture.naturalWidth * k));
  const H = (art.height = Math.round(picture.naturalHeight * k));
  const g = art.getContext("2d", { willReadFrequently: true });
  g.drawImage(picture, 0, 0, W, H);
  let data;
  try {
    data = g.getImageData(0, 0, W, H).data;
  } catch {
    return { art, cx: W / 2, sideY: H * 0.12, span: W * 0.9, bottom: H }; // picture from another site: cannot measure
  }
  const solid = (x, y) => data[(y * W + x) * 4 + 3] > 60;
  let top = H;
  let bottom = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (solid(x, y)) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  if (bottom <= top) return { art, cx: W / 2, sideY: H * 0.12, span: W * 0.9, bottom: H };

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
    (average(rows.filter((o) => o.l <= left + span * 0.02)) + average(rows.filter((o) => o.r >= right - span * 0.02))) / 2;

  // fade out what would be behind the neck
  const fade = g.createLinearGradient(0, sideY - span * 0.14, 0, sideY + span * 0.02);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(0, 0, W, H);
  return { art, cx: (left + right) / 2, sideY, span, bottom };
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

export function createNecklace(picture) {
  const piece = prepareNecklace(picture);
  const smooth = { x: oneEuro(1, 0.02), y: oneEuro(1, 0.02), w: oneEuro(0.6, 0.01), a: oneEuro(0.8, 0.5) };
  let shoulders = null;
  let at = null;
  let face = null;
  let seenAt = 0;

  /**
   * Draws one camera frame. `facePoints` / `bodyPoints` are MediaPipe landmarks (0..1); bodyPoints may be
   * undefined on frames where the body was not measured. Returns "ok", "back" (too close) or "lost".
   */
  return function draw(ctx, facePoints, bodyPoints, W, H, fit, now) {
    const px = (p) => ({ x: p.x * W, y: p.y * H, z: (p.z ?? 0) * W, visibility: p.visibility });
    if (bodyPoints) {
      const [a, b] = [px(bodyPoints[11]), px(bodyPoints[12])];
      if (Math.min(a.visibility ?? 1, b.visibility ?? 1) > 0.5)
        shoulders = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: Math.hypot(b.x - a.x, b.y - a.y), a: slope(a, b), now };
    }
    if (facePoints) {
      face = facePoints.map(px);
      seenAt = now;
      const chin = face[152];
      const faceW = dist(face[234], face[454]);
      const faceH = dist(face[10], chin);
      // the middle of the jaw is closer to the neck than the tip of the chin when the head turns
      let x = (chin.x + (face[172].x + face[397].x) / 2) / 2;
      let y = chin.y + faceH * DROP;
      let a = slope(face[33], face[263]) * 0.35;
      const s = shoulders;
      if (s && now - s.now < 1000 && s.w > faceW * 1.5) {
        x = mix(x, s.x, 0.5);
        y = mix(y, clamp(s.y - s.w * 0.14, chin.y + faceH * 0.12, chin.y + faceH * 0.55), 0.6);
        a = s.a;
      }
      at = { x: smooth.x(x, now), y: smooth.y(y, now), w: smooth.w(faceW * WIDTH, now), a: smooth.a(a, now) };
    } else if (!at || now - seenAt > 400) {
      at = null;
      return "lost";
    }

    const scale = (at.w / piece.span) * (fit.size / 100);
    const y = at.y - (fit.up / 100) * H;
    ctx.save();
    ctx.beginPath(); // everything except the face, so the chin stays in front
    ctx.rect(0, 0, W, H);
    OVAL.forEach((i, n) => (n ? ctx.lineTo(face[i].x, face[i].y) : ctx.moveTo(face[i].x, face[i].y)));
    ctx.closePath();
    ctx.clip("evenodd");
    ctx.translate(at.x, y);
    ctx.rotate(at.a);
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = at.w * 0.04;
    ctx.shadowOffsetY = at.w * 0.025;
    ctx.drawImage(piece.art, -piece.cx * scale, -piece.sideY * scale, piece.art.width * scale, piece.art.height * scale);
    ctx.restore();
    return y + (piece.bottom - piece.sideY) * scale > H ? "back" : "ok";
  };
}
