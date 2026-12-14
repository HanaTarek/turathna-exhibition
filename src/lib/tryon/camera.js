/**
 * The one place the try-on asks for the camera.
 *
 * Why this exists: "NotReadableError: Could not start video source" means the browser asked the camera and the camera
 * said "I'm busy / I can't start". Besides another app holding it (Zoom, Teams, OBS, the Windows Camera app, another
 * browser), the page can cause it ITSELF:
 *   - React (dev mode) mounts → unmounts → mounts every component once, so two camera requests overlap;
 *   - "Switch camera" / "Try again" stop one stream and immediately ask for the next, before the driver let go of it.
 * Webcams on Windows and many Android phones fail the second request in those cases.
 *
 * So here: (1) only ONE request runs at a time, (2) a short pause after a stream is released, (3) a busy camera is
 * retried a couple of times, (4) if the driver refuses the HD request, simpler constraints are tried.
 * Errors that retrying cannot fix (permission denied, no camera) are thrown at once.
 * (5) If the browser's DEFAULT camera still won't start (laptops often list an infrared / virtual camera first), every
 *     other camera on the device is tried by its own id: real webcams first, IR / depth / virtual ones last.
 */

const RETRY_PAUSES = [0, 500, 1200]; // ms before attempt 1, 2, 3
const SETTLE_MS = 350; // the driver needs a moment to let go of a stream we just stopped

let queue = Promise.resolve(); // requests wait for each other here
let releasedAt = 0;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Stop every track of a stream and remember when, so the next request waits for the camera to be free. */
export function stopStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
  releasedAt = Date.now();
}

/** Errors a new attempt cannot fix: don't retry, tell the visitor. */
const FINAL = new Set([
  "NotAllowedError",
  "SecurityError",
  "NotFoundError",
  "DevicesNotFoundError",
]);

async function request(facing) {
  const attempts = [
    {
      facingMode: { ideal: facing },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    { facingMode: { ideal: facing } }, // some drivers refuse a size but accept the camera
    true, // any camera at all
  ];
  let last;
  for (const video of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: false, video });
    } catch (e) {
      last = e;
      if (FINAL.has(e?.name)) throw e;
    }
  }
  throw last;
}

/** Last resort: open each camera of the device by its id. Returns a stream or null. */
async function fromEachDevice() {
  let cameras = [];
  try {
    cameras = (await navigator.mediaDevices.enumerateDevices()).filter(
      (d) => d.kind === "videoinput" && d.deviceId,
    );
  } catch {
    return null;
  }
  const odd =
    /infrared|\bir\b|depth|virtual|obs|snap|droidcam|manycam|broadcast/i;
  cameras.sort((a, b) => odd.test(a.label) - odd.test(b.label));
  console.warn(
    "[try-on] default camera failed; cameras found:",
    cameras.map((c) => c.label || c.deviceId),
  );
  for (const camera of cameras) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { deviceId: { exact: camera.deviceId } },
      });
    } catch (e) {
      if (FINAL.has(e?.name)) throw e;
    }
  }
  return null;
}

async function acquire(facing, cancelled) {
  for (let i = 0; i < RETRY_PAUSES.length; i++) {
    const pause = Math.max(
      RETRY_PAUSES[i],
      releasedAt + SETTLE_MS - Date.now(),
    );
    if (pause > 0) await wait(pause);
    if (cancelled()) return null;
    try {
      const stream = await request(facing);
      if (cancelled()) {
        stopStream(stream); // the visitor left while the camera was starting: give it straight back
        return null;
      }
      return stream;
    } catch (e) {
      if (FINAL.has(e?.name)) throw e;
      if (i < RETRY_PAUSES.length - 1) continue;
      const stream = await fromEachDevice();
      if (!stream) throw e;
      if (cancelled()) {
        stopStream(stream);
        return null;
      }
      return stream;
    }
  }
  return null;
}

/**
 * Resolves with a MediaStream, or null when `cancelled()` became true (the caller has already gone).
 * Rejects with the browser's own error (check `.name`).
 */
export function openCamera(facing, cancelled = () => false) {
  const job = queue.then(() => acquire(facing, cancelled));
  queue = job.catch(() => {}); // one failure must not block the next request
  return job;
}

/** NotAllowedError → "denied", NotReadableError → "busy", NotFoundError → "nocamera", anything else → "error". */
export function cameraStatus(e) {
  switch (e?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotReadableError":
    case "AbortError":
    case "TrackStartError":
      return "busy";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "nocamera";
    default:
      return "error";
  }
}
