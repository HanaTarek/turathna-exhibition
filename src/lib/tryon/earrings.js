/** Earring try-on: trim the empty border off the cut-out, then draw one on each ear, both facing outwards. */

/** Returns { art, anchor }: the picture without its transparent border, and where its top (the stud) is, 0..1 across. */
export function prepareEarring(picture) {
  const W = picture.naturalWidth;
  const H = picture.naturalHeight;
  const full = document.createElement("canvas");
  full.width = W;
  full.height = H;
  const g = full.getContext("2d", { willReadFrequently: true });
  g.drawImage(picture, 0, 0);
  let data;
  try {
    data = g.getImageData(0, 0, W, H).data;
  } catch {
    return { art: full, anchor: 0.5 };
  }
  let left = W, right = -1, top = H, bottom = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (data[(y * W + x) * 4 + 3] > 40) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
  if (right < 0) return { art: full, anchor: 0.5 };
  const art = document.createElement("canvas");
  art.width = right - left + 1;
  art.height = bottom - top + 1;
  art.getContext("2d").drawImage(full, -left, -top);
  // the middle of the top 5% of the piece = the point that sits on the earlobe
  let sum = 0, n = 0;
  for (let y = top; y <= top + art.height * 0.05; y++)
    for (let x = left; x <= right; x++)
      if (data[(y * W + x) * 4 + 3] > 40) {
        sum += x - left;
        n++;
      }
  return { art, anchor: n ? sum / n / art.width : 0.5 };
}

/**
 * `at` = one ear from the placement rule; `at.side` = -1 / 1: left or right of the nose in the CAMERA picture.
 * `faces` = which way the uploaded cut-out is turned. `mirrored` = the screen shows the camera as a mirror.
 */
export function drawEarring(ctx, { art, anchor }, at, { scale, up, faces, mirrored }) {
  const h = at.h * scale;
  const w = (h * art.width) / art.height;
  const screenSide = mirrored ? -at.side : at.side;
  const wanted = screenSide < 0 ? "left" : "right"; // outwards
  // flip for the other ear; flip once more because a mirrored screen flips the whole canvas
  const flip = (wanted !== faces) !== mirrored;
  ctx.save();
  ctx.translate(at.x, at.y - up);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(art, -anchor * w, 0, w, h);
  ctx.restore();
}
