// Runs after `npm install`: puts the try-on engine and its models in public/mediapipe so the site serves them itself.
import { cp, mkdir, stat, writeFile } from "node:fs/promises";

const MODELS = [
  "face_landmarker/face_landmarker",
  "hand_landmarker/hand_landmarker",
  "pose_landmarker/pose_landmarker_lite",
];
try {
  await cp("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe/wasm", { recursive: true });
  await mkdir("public/mediapipe/models", { recursive: true });
  for (const m of MODELS) {
    const file = `public/mediapipe/models/${m.split("/")[1]}.task`;
    if (await stat(file).catch(() => null)) continue;
    const res = await fetch(`https://storage.googleapis.com/mediapipe-models/${m}/float16/1/${file.split("/").pop()}`);
    if (!res.ok) throw new Error(`${m}: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
} catch (e) {
  console.warn(`[try-on] setup incomplete (${e.message}). Run: node scripts/setup-tryon.mjs`);
}
