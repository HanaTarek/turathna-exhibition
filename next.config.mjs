// PLACE AT: next.config.mjs  (EDITED FILE – replace the existing one)
const isDev = process.env.NODE_ENV === "development";
/* Sanity's asset CDN is ALWAYS allowed. (It used to depend on CRAFTS_SOURCE, but Next reads this file only once at start-up
 * and does not re-read it when .env.local changes, which blocked the images until a full restart.) Harmless when unused. */
const sanityCdn = " https://cdn.sanity.io";
/* Where the converted HLS streams live (Cloudflare R2 public URL). hls.js fetches the playlist and pieces with
 * fetch/XHR (connect-src); Safari's built-in HLS player loads them as media (media-src). */
let r2Origin = "";
try {
  if (process.env.R2_PUBLIC_URL)
    r2Origin = " " + new URL(process.env.R2_PUBLIC_URL).origin;
} catch {
  console.warn(
    "[next.config] R2_PUBLIC_URL is not a valid URL – HLS streams will be blocked by the CSP",
  );
}
/*
 * Content-Security-Policy.
 * Next.js emits small inline bootstrap scripts, and a nonce-based CSP would force EVERY request to be
 * rendered dynamically (slower, no static caching), so this uses 'unsafe-inline' for scripts/styles while locking
 * down everything else: no third-party origins at all, no plugins, no framing, no form posts elsewhere.
 * Fonts are self-hosted by next/font at build time, so nothing is fetched from Google at runtime.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${sanityCdn}`,
  `connect-src 'self' blob: data:${sanityCdn}${r2Origin}`, // blob:/data: → <model-viewer> textures; the CDN → .glb models
  `media-src 'self' blob:${sanityCdn}${r2Origin}`, // blob: → hls.js feeds the <video> through Media Source Extensions
  "font-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // only meaningful over HTTPS (ignored on http://localhost) – safe to leave on
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000, // static artwork: cache a year
    qualities: [60, 75], // 60 is used by product photos (Next 16 only serves the qualities listed here)
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/**" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // artwork never changes under the same name → cache hard (rename the file when you replace it)
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // clips never change under the same name either (rename when you replace one). Range requests still work.
      // 3D models: same rule – rename the .glb when you replace it
      {
        source: "/models/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/videos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
