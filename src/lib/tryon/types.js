/**
 * Which try-on a product gets, and where it is drawn. To add a category: add one entry to TRY_ON (and, if wanted,
 * a keyword rule to GUESS and an option to the Studio's "Try it on" list).
 *   kind "floor"  : camera + a picture the visitor lays on the floor (no AI model)
 *   kind "track"  : `model` landmarks + `place(points)` → [{ x, y, w, h?, angle, top? }] in video pixels
 */
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const tilt = (a, b) => {
  const [l, r] = a.x < b.x ? [a, b] : [b, a];
  return Math.atan2(r.y - l.y, r.x - l.x);
};
const seen = (...pts) => pts.every((p) => (p.visibility ?? 1) > 0.5);

function glasses(p) {
  return [
    {
      ...mid(p[33], p[263]),
      w: dist(p[33], p[263]) * 1.5,
      angle: tilt(p[33], p[263]),
    },
  ];
}
function earrings(p, { lengthCm }) {
  const d3 = (a, b) =>
    Math.hypot(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));
  const face = d3(p[234], p[454]); // about 14 cm on an adult; does not shrink when the head turns
  // p[1] is the nose tip: when the head turns, the ear on the far side is hidden
  return [
    [p[177], p[234]],
    [p[401], p[454]],
  ]
    .filter(([, side]) => dist(p[1], side) > face * 0.34)
    .map(([lobe]) => {
      const side = lobe.x < p[1].x ? -1 : 1;
      return {
        x: lobe.x + side * face * 0.04, // a little outwards, off the cheek
        y: lobe.y,
        h: (face * (lengthCm || 5.5)) / 14,
        side,
      };
    });
}
function necklace(p) {
  const h = dist(p[10], p[152]);
  return [
    {
      x: p[152].x,
      y: p[152].y + h * 0.2,
      w: dist(p[234], p[454]) * 1.1,
      angle: tilt(p[33], p[263]),
      top: true,
    },
  ];
}
function watch(p) {
  const wrist = p[0];
  const palm = p[9];
  return [
    {
      x: wrist.x + (wrist.x - palm.x) * 0.15,
      y: wrist.y + (wrist.y - palm.y) * 0.15,
      w: dist(p[5], p[17]) * 1.15,
      angle: Math.atan2(palm.y - wrist.y, palm.x - wrist.x) + Math.PI / 2,
    },
  ];
}
/**
 * Lines up the shoulders of the picture with the shoulders of the person.
 * `shoulderShare` = how much of the picture's width its shoulders take (measured from the cut-out).
 * `maxLength` = longest allowed height, as a multiple of shoulder-to-hip (only when the hips are in view).
 */
const garment =
  (maxLength) =>
  (p, { shoulderShare = 0.75, aspect = 1 } = {}) => {
    if (!seen(p[11], p[12])) return [];
    const s = mid(p[11], p[12]);
    const width = dist(p[11], p[12]);
    // the outside of the shoulders is about 1.3 × the distance between the two shoulder joints the camera finds
    let w = (width * 1.3) / Math.min(1, Math.max(0.6, shoulderShare));
    if (seen(p[23], p[24]))
      w = Math.min(w, (dist(s, mid(p[23], p[24])) * maxLength) / aspect);
    return [
      {
        x: s.x,
        y: s.y - width * 0.28,
        w,
        angle: tilt(p[11], p[12]),
        top: true,
      },
    ];
  };

/** Share of a trimmed cut-out's width taken by its shoulders: the middle value of a few rows near the top. */
export function shoulderShare(art) {
  try {
    const { width: W, height: H } = art;
    const g = art.getContext("2d", { willReadFrequently: true });
    const rows = [0.12, 0.15, 0.18, 0.21, 0.24].map((at) => {
      const { data } = g.getImageData(0, Math.floor(H * at), W, 1);
      let left = W,
        right = -1;
      for (let x = 0; x < W; x++)
        if (data[x * 4 + 3] > 40) {
          if (x < left) left = x;
          right = x;
        }
      return right < 0 ? 0 : (right - left + 1) / W;
    });
    return rows.sort((a, b) => a - b)[2] || undefined;
  } catch {
    return undefined; // unreadable picture: the default share is used
  }
}

function bag(p) {
  if (!seen(p[11], p[12])) return [];
  const width = dist(p[11], p[12]);
  return [
    {
      x: p[12].x + Math.sign(p[12].x - p[11].x) * width * 0.1,
      y: p[12].y,
      w: width * 0.75,
      angle: 0,
      top: true,
    },
  ];
}

export const TRY_ON = {
  rug: { kind: "floor", facing: "environment" },
  glasses: {
    kind: "track",
    model: "face",
    facing: "user",
    place: glasses,
    cutout: true,
  },
  earrings: {
    kind: "track",
    model: "face",
    facing: "user",
    place: earrings,
    cutout: true,
  },
  necklace: {
    kind: "track",
    model: "face",
    facing: "user",
    place: necklace,
    cutout: true,
  },
  watch: {
    kind: "track",
    model: "hand",
    facing: "environment",
    place: watch,
    cutout: true,
  },
  top: {
    kind: "track",
    model: "pose",
    facing: "user",
    place: garment(1.45),
    cutout: true,
  },
  dress: {
    kind: "track",
    model: "pose",
    facing: "user",
    place: garment(2.6),
    cutout: true,
  },
  bag: {
    kind: "track",
    model: "pose",
    facing: "user",
    place: bag,
    cutout: true,
  },
};

const GUESS = [
  ["glasses", /\b(sun)?glasses\b/i],
  ["earrings", /\bearrings?\b/i],
  ["necklace", /\b(necklace|pendant)\b/i],
  ["watch", /\b(watch|bracelet|bangle)\b/i],
  ["bag", /\b(bag|handbag|tote)\b/i],
  ["dress", /\b(dress|abaya|galabeya|gown|kaftan)\b/i],
  ["top", /\b(shirt|t-shirt|jacket|vest|blouse|top)\b/i],
  ["rug", /\b(rug|carpet|kilim|mat)\b/i],
];

/** Studio choice first, then the English name, then the craft. Returns null when try-on can't be done honestly. */
export function resolveTryOn(product) {
  const id =
    product.tryOn ??
    GUESS.find(([, re]) => re.test(product.name.en))?.[0] ??
    (/rug|carpet|kilim/.test(product.craft.slug) ? "rug" : null);
  const type = TRY_ON[id];
  if (!type) return null;
  // The product's normal photo is NEVER used for a try-on (its background would be pasted over the room / the visitor).
  // Priority: 1) the 3D model (rugs, lib/tryon/rug3d.js)  2) the Studio's "try-on image" (a transparent cut-out).
  const image = product.tryOnImage ?? null;
  // NOT called `model`: for worn items `model` already means the tracker ("face" / "hand" / "pose")
  const rugModel = type.kind === "floor" ? (product.model ?? null) : null;
  // widthCm = the real width of the cut-out (Studio field): lets the necklace be drawn at its true size
  return image || rugModel
    ? {
        ...type,
        id,
        image,
        rugModel,
        widthCm: product.tryOnWidthCm ?? null,
        lengthCm: product.tryOnLengthCm ?? null, // earrings
        faces: product.tryOnFaces === "right" ? "right" : "left",
      }
    : null;
}
