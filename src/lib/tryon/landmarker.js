/** Loads the ONE MediaPipe model a try-on needs, on demand, from our own site (see scripts/setup-tryon.mjs). */
const MODELS = {
  face: ["FaceLandmarker", "face_landmarker.task"],
  hand: ["HandLandmarker", "hand_landmarker.task"],
  pose: ["PoseLandmarker", "pose_landmarker_lite.task"],
};
const cache = {};

/* MediaPipe prints plain information ("INFO: Created TensorFlow Lite XNNPACK delegate…") through console.error, and
 * Next.js shows that as an error in development. Send those lines to console.debug; real errors pass through.
 * Has to happen BEFORE the wasm loads, because it keeps its own reference to console.error. */
let quietened = false;
function quietInfoLines() {
  if (quietened) return;
  quietened = true;
  const report = console.error;
  console.error = (...args) =>
    String(args[0]).startsWith("INFO:") ? console.debug(...args) : report.apply(console, args);
}

async function create(model) {
  quietInfoLines();
  const vision = await import("@mediapipe/tasks-vision");
  const [name, file] = MODELS[model];
  const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const make = (delegate) =>
    vision[name].createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `/mediapipe/models/${file}`, delegate },
      runningMode: "VIDEO",
    });
  return make("GPU").catch(() => make("CPU"));
}

export function loadLandmarker(model) {
  cache[model] ??= create(model).catch((e) => {
    delete cache[model]; // let "Try again" really try again
    throw e;
  });
  return cache[model];
}
