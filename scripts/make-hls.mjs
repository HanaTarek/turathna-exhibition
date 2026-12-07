#!/usr/bin/env node
/**
 * Makes an adaptive HLS stream (360p / 720p / 1080p, 2-second pieces, sound inside every quality) from a video.
 *
 *   node scripts/make-hls.mjs public/videos/rugs/report1-v3.mp4 public/videos/rugs/report2-v3.mp4 ...
 *
 * Each video <name>.mp4 becomes the folder  <its folder>/hls/<name>/  with master.m3u8 inside, so use
 *   src: "/videos/rugs/hls/<name>/master.m3u8"
 * in src/data/crafts/rugs.js. Needs ffmpeg and ffprobe on the PATH (Windows, macOS and Linux).
 *
 * Optional environment variables:
 *   HLS_MAX_HEIGHT=720   leave out the 1080p quality (a player that is under ~900px wide never uses it: ~60% less to upload)
 *   HLS_PRESET=veryfast  faster, slightly larger files (default: slow)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

const LADDER = {
  360: { video: 600, maxrate: 700, buffer: 1000 },
  720: { video: 2500, maxrate: 2900, buffer: 4000 },
  1080: { video: 5000, maxrate: 5800, buffer: 8000 },
};
const MAX_HEIGHT = Number(process.env.HLS_MAX_HEIGHT || 1080);
const PRESET = process.env.HLS_PRESET || "slow";

const inputs = process.argv.slice(2);
if (!inputs.length) {
  console.error("usage: node scripts/make-hls.mjs <video.mp4> [more videos...]");
  process.exit(1);
}

function probe(args) {
  const r = spawnSync("ffprobe", ["-v", "error", ...args], { encoding: "utf8" });
  if (r.error) {
    console.error("ffprobe was not found. Install ffmpeg (https://ffmpeg.org) and make sure it is on the PATH.");
    process.exit(1);
  }
  return r.stdout.trim();
}

function folderSize(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    total += entry.isDirectory() ? folderSize(p) : statSync(p).size;
  }
  return total;
}

for (const input of inputs) {
  if (!existsSync(input)) {
    console.error(`not found: ${input}`);
    process.exit(1);
  }
  const name = path.basename(input, path.extname(input));
  const out = path.join(path.dirname(input), "hls", name);
  // plain values, first line only ("csv" output carries a trailing comma on phone videos that have rotation data)
  const first = (args) => probe([...args, "-of", "default=nw=1:nk=1", input]).split(/\r?\n/)[0].trim();
  let sourceHeight = Number(first(["-select_streams", "v:0", "-show_entries", "stream=height"]));
  // phone videos are often stored sideways with a 90/270 rotation flag: the displayed height is the stored width
  const rotation = Math.abs(parseInt(first(["-select_streams", "v:0", "-show_entries", "stream_side_data=rotation"]), 10)) || 0;
  if (rotation === 90 || rotation === 270) sourceHeight = Number(first(["-select_streams", "v:0", "-show_entries", "stream=width"]));
  const hasAudio = first(["-select_streams", "a", "-show_entries", "stream=index"]) !== "";

  // never make a quality taller than the original (that only makes the files bigger)
  let heights = Object.keys(LADDER).map(Number).filter((h) => h <= Math.min(sourceHeight, MAX_HEIGHT));
  if (!heights.length) heights = [360];
  const n = heights.length;

  rmSync(out, { recursive: true, force: true });
  for (let i = 0; i < n; i++) mkdirSync(path.join(out, `v${i}`), { recursive: true });

  const split = `[0:v]split=${n}${heights.map((_, i) => `[s${i}]`).join("")}`;
  const scales = heights.map((h, i) => `[s${i}]scale=-2:${h}[v${i}]`);
  const args = ["-hide_banner", "-loglevel", "warning", "-y", "-i", input, "-filter_complex", [split, ...scales].join(";")];
  heights.forEach((_, i) => args.push("-map", `[v${i}]`));
  if (hasAudio) heights.forEach(() => args.push("-map", "0:a"));
  args.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", PRESET, "-sc_threshold", "0");
  args.push("-force_key_frames", "expr:gte(t,n_forced*2)"); // a clean cut every 2 seconds, whatever the frame rate
  heights.forEach((h, i) => {
    const q = LADDER[h] ?? LADDER[360];
    args.push(`-b:v:${i}`, `${q.video}k`, `-maxrate:v:${i}`, `${q.maxrate}k`, `-bufsize:v:${i}`, `${q.buffer}k`);
  });
  if (hasAudio) args.push("-c:a", "aac", "-b:a", "96k", "-ac", "2");
  args.push("-f", "hls", "-hls_time", "2", "-hls_playlist_type", "vod", "-hls_flags", "independent_segments");
  args.push("-hls_segment_filename", path.join(out, "v%v", "seg_%03d.ts"));
  args.push("-master_pl_name", "master.m3u8");
  args.push("-var_stream_map", heights.map((_, i) => (hasAudio ? `v:${i},a:${i}` : `v:${i}`)).join(" "));
  args.push(path.join(out, "v%v", "index.m3u8"));

  console.log(`\n${input}  (${sourceHeight}p${hasAudio ? "" : ", no sound"}) → ${heights.map((h) => `${h}p`).join(" / ")}`);
  const r = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (r.error || r.status !== 0) {
    console.error("ffmpeg failed.");
    process.exit(1);
  }
  const mb = (folderSize(out) / 1e6).toFixed(1);
  const publicUrl = "/" + path.relative("public", path.join(out, "master.m3u8")).split(path.sep).join("/");
  console.log(`done: ${out}  (${mb} MB)\nuse:  src: "${publicUrl}"`);
}
