// PLACE AT: src/components/craft/WovenArt.jsx  (NEW FILE)
import { useMemo } from "react";

/**
 * A tiny kilim drawn in code: the stand-in for a photo or video poster that has not been added yet.
 * Deterministic (same `seed` → same rug, so server and browser always agree) and light: one <path> per colour.
 * It is decorative only (aria-hidden) – the real name of the piece is always written next to it.
 */
const W = 24;
const H = 30; // 4 : 5, like the craft cards; `slice` crops it to any other shape
const PALETTES = [
  { bg: "#f3dfbf", a: "#0f4163", b: "#c8902f", c: "#9a3b2b", d: "#1f6f6a" },
  { bg: "#0f4163", a: "#f3dfbf", b: "#ecc468", c: "#9a3b2b", d: "#185786" },
  { bg: "#9a3b2b", a: "#f3dfbf", b: "#0f4163", c: "#ecc468", d: "#6e2a1f" },
  { bg: "#e9cf9f", a: "#185786", b: "#9a3b2b", c: "#0f4163", d: "#c8902f" },
];
const RINGS = ["c", "b", "a", "d"];

/** Which colour a cell gets: border bands first, then one of three field patterns chosen by the seed. */
function cellKey(x, y, seed) {
  const edge = Math.min(x, W - 1 - x, y, H - 1 - y);
  if (edge <= 1) return "a";
  if (edge === 2) return "b";
  if (edge === 3) return "bg";
  if (edge === 4) return (x + y) % 2 ? "c" : "bg"; // the little zig-zag line inside the border

  const dx = Math.abs(x - (W - 1) / 2);
  const dy = Math.abs(y - (H - 1) / 2);
  const shift = (seed >> 1) % 4;
  switch (seed % 3) {
    case 0: {
      // stepped diamonds
      const r = Math.floor((dx + dy * 0.8) / 2.2);
      return r > 5 ? ((x % 4 === 0 && y % 4 === 0) ? "b" : "bg") : RINGS[(r + shift) % 4];
    }
    case 1: {
      // zig-zag bands
      const zig = Math.abs(((x + y) % 6) - 3);
      const band = Math.floor((y - 5) / 4) % 2;
      return zig < 1.5 ? (band ? RINGS[shift % 4] : "a") : band ? "bg" : "d";
    }
    default: {
      // nested frames with a hooked centre
      const r = Math.floor(Math.max(dx, dy * 0.8) / 2);
      return r > 5 ? "bg" : RINGS[(r + shift) % 4];
    }
  }
}

function build(seed) {
  const palette = PALETTES[seed % PALETTES.length];
  const runs = { a: "", b: "", c: "", d: "" };
  for (let y = 0; y < H; y += 1) {
    let x = 0;
    while (x < W) {
      const key = cellKey(x, y, seed);
      let end = x + 1;
      while (end < W && cellKey(end, y, seed) === key) end += 1;
      if (key !== "bg") runs[key] += `M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  }
  return { palette, runs };
}

export function WovenArt({ seed = 0, className }) {
  const { palette, runs } = useMemo(() => build(Math.abs(Math.trunc(seed))), [seed]);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <rect width={W} height={H} fill={palette.bg} />
      {Object.entries(runs).map(([key, d]) => (d ? <path key={key} d={d} fill={palette[key]} /> : null))}
    </svg>
  );
}
