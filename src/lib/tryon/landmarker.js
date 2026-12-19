/** Loads the ONE MediaPipe model a try-on needs, on demand, from our own site (see scripts/setup-tryon.mjs). */
const MODELS = {
  face: ["FaceLandmarker", "face_landmarker.task"],
  hand: ["HandLandmarker", "hand_landmarker.task"],
  pose: ["PoseLandmarker", "pose_landmarker_lite.task"],
};

/**
 * Per-model options.
 *   max   = how many people / hands to follow (default 1). The necklace asks for several so it can choose WHO to dress
 *           instead of letting each model pick its own person (which put one person's necklace on another's shoulders).
 *   matrix = (face only) also return each face's head-pose matrix, which the necklace uses to measure the visitor only
 *            while the head faces the camera.
 *   loose = accept weaker detections. Tracking then survives fast movement, motion blur and a hijab covering the
 *           forehead / ears, at the price of an occasional false detection.
 */
const OPTIONS = {
  face: ({ max, loose, matrix }) => ({
    numFaces: max,
    ...(matrix && { outputFacialTransformationMatrixes: true }),
    ...(loose && {
      minFaceDetectionConfidence: 0.3,
      minFacePresenceConfidence: 0.3,
      minTrackingConfidence: 0.3,
    }),
  }),
  hand: ({ max }) => ({ numHands: max }),
  pose: ({ max, loose }) => ({
    numPoses: max,
    ...(loose && {
      minPoseDetectionConfidence: 0.35,
      minPosePresenceConfidence: 0.35,
      minTrackingConfidence: 0.35,
    }),
  }),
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
    String(args[0]).startsWith("INFO:")
      ? console.debug(...args)
      : report.apply(console, args);
}

async function create(model, options) {
  quietInfoLines();
  const vision = await import("@mediapipe/tasks-vision");
  const [name, file] = MODELS[model];
  const fileset =
    await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const make = (delegate) =>
    vision[name].createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `/mediapipe/models/${file}`, delegate },
      runningMode: "VIDEO",
      ...OPTIONS[model](options),
    });
  return make("GPU").catch(() => make("CPU"));
}

export function loadLandmarker(model, { max = 1, loose = false, matrix = false } = {}) {
  const key = `${model}:${max}:${loose}:${matrix}`; // same model with other options = another landmarker
  cache[key] ??= create(model, { max, loose, matrix }).catch((e) => {
    delete cache[key]; // let "Try again" really try again
    throw e;
  });
  return cache[key];
}
