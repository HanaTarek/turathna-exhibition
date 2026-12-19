"use client";
import { useEffect, useRef, useState } from "react";
import { cameraStatus, openCamera, stopStream } from "@/lib/tryon/camera";
import { loadLandmarker } from "@/lib/tryon/landmarker";
import { createNecklace } from "@/lib/tryon/necklace";

const IDLE_CLOSE_MS = 3 * 60 * 1000; // kiosk: never leave the camera on for a visitor who walked away
const START = { x: 50, y: 70, size: 70, turn: 0, tilt: 60 };
// the necklace looks for up to 3 people (so it can pick the closest one and match shoulders to the right face) and accepts
// weaker detections, which keeps it on during fast movement and with a hijab (see landmarker.js).
// The face model also returns each head's pose, so the visitor is only measured while facing the camera (profile.js).
const FACE_MANY = { max: 3, loose: true, matrix: true };
const BODY_MANY = { max: 3, loose: true };

/**
 * Live camera try-on. Mounted only after the visitor presses "Try it on", so the camera and the AI model are never
 * touched before that. Unmounting (another tab, Close, leaving the page) stops the camera. Nothing is uploaded.
 */
export function TryOn({ config, alt, labels, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const [facing, setFacing] = useState(config.facing);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("starting"); // starting | live | denied | busy | nocamera | unsupported | error
  const [mirrored, setMirrored] = useState(config.facing === "user");
  const [found, setFound] = useState(true);
  const [tooClose, setTooClose] = useState(false);
  const [adjusting, setAdjusting] = useState(config.id !== "necklace"); // the sliders panel
  const [detail, setDetail] = useState(""); // the browser's own error, shown to developers only
  const [full, setFull] = useState(false);
  const [rug, setRug] = useState(START);
  // covered = hijab / scarf: show the whole chain. null = decided by the engine from the colour under the chin (autoCovered),
  // true / false = the visitor pressed the button
  const [fit, setFit] = useState({ size: 100, up: 0, covered: null });
  const [autoCovered, setAutoCovered] = useState(false);
  const covered = fit.covered ?? autoCovered;
  const fitRef = useRef(fit);
  const pointers = useRef(new Map());
  const rootRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    fitRef.current = fit;
    closeRef.current = onClose;
  });

  // The pop-up around us can close BEFORE this component is removed: a tap outside it, Esc or the browser's Back button
  // hide the native <dialog> at once, but React only removes us after the route change has finished (slow or interrupted:
  // the camera would keep running behind a pop-up that is already gone). So the camera follows the dialog, not the router.
  useEffect(() => {
    const dialog = rootRef.current?.closest("dialog");
    if (!dialog) return; // the standalone product page: no dialog, unmounting is enough
    const release = () => closeRef.current();
    dialog.addEventListener("close", release);
    dialog.addEventListener("cancel", release);
    return () => {
      dialog.removeEventListener("close", release);
      dialog.removeEventListener("cancel", release);
    };
  }, []);

  // on the product's own page there is a header above the card: bring the camera and its buttons into view
  useEffect(() => {
    if (!full)
      rootRef.current?.closest(".rg-solo")?.scrollIntoView({ block: "start" });
  }, [full]);

  useEffect(() => {
    let timer;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => closeRef.current(), IDLE_CLOSE_MS);
    };
    const hidden = () => document.hidden && closeRef.current();
    arm();
    document.addEventListener("pointerdown", arm, true);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", arm, true);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    let stream;
    let raf;
    const video = videoRef.current;
    const stop = () => {
      cancelAnimationFrame(raf);
      video.pause();
      video.srcObject = null; // let go of the stream BEFORE its tracks are stopped
      stopStream(stream);
      stream = undefined;
    };

    async function start() {
      setStatus("starting");
      if (!navigator.mediaDevices?.getUserMedia)
        return setStatus("unsupported");
      try {
        // one request at a time, waits for the previous stream to be released, retries a busy camera (see camera.js)
        stream = await openCamera(facing, () => !alive);
        if (!stream) return;
        if (!alive) return stop(); // we were removed while the camera was starting: give it back
        const videoTrack = stream.getVideoTracks()[0];
        // another app took the camera while we were using it
        videoTrack.addEventListener("ended", () => {
          if (!alive) return;
          cancelAnimationFrame(raf);
          setStatus("busy");
        });
        setMirrored(videoTrack.getSettings().facingMode !== "environment");
        video.srcObject = stream;
        await video.play();
        if (config.kind === "floor") return alive && setStatus("live");

        const necklace = config.id === "necklace";
        const picture = new window.Image();
        picture.src = config.image;
        // everything the try-on needs is loaded BEFORE it goes live (the pose model used to load afterwards: blank video)
        const [landmarker, body] = await Promise.all([
          loadLandmarker(config.model, necklace ? FACE_MANY : undefined),
          // the shoulders make the fit better, but the necklace works without them
          necklace ? loadLandmarker("pose", BODY_MANY).catch(() => null) : null,
          picture.decode(),
        ]);
        if (!alive) return;
        setStatus("live");
        if (!necklace) return track(landmarker, picture);
        trackNecklace(
          landmarker,
          body,
          createNecklace(picture, { widthCm: config.widthCm }),
        );
      } catch (e) {
        stop();
        if (!alive) return;
        console.warn("[try-on]", e);
        setDetail(`${e?.name ?? "Error"}: ${e?.message ?? ""}`);
        setStatus(cameraStatus(e));
      }
    }

    function trackNecklace(face, body, draw) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      let lastTime = -1;
      let count = 0;
      // the colour of a patch of the camera picture, for the "is the neck covered?" check: the picture is copied to a
      // tiny canvas (at most once per camera frame, and only when the necklace asks, a few times a second)
      const tiny = document.createElement("canvas");
      const tinyCtx = tiny.getContext("2d", { willReadFrequently: true });
      let tinyOf = -1;
      const sample = (x, y, r) => {
        const { videoWidth: vw, videoHeight: vh } = video;
        if (!vw || !vh) return null;
        if (tinyOf !== lastTime) {
          tiny.width = 96;
          tiny.height = Math.max(1, Math.round((96 * vh) / vw));
          tinyCtx.drawImage(video, 0, 0, tiny.width, tiny.height);
          tinyOf = lastTime;
        }
        const k = tiny.width / vw;
        const cx = Math.round(x * k);
        const cy = Math.round(y * k);
        const rr = Math.max(1, Math.round(r * k));
        if (
          cx - rr < 0 ||
          cy - rr < 0 ||
          cx + rr >= tiny.width ||
          cy + rr >= tiny.height
        )
          return null; // outside the picture
        try {
          const { data } = tinyCtx.getImageData(
            cx - rr,
            cy - rr,
            2 * rr + 1,
            2 * rr + 1,
          );
          const sum = [0, 0, 0];
          for (let i = 0; i < data.length; i += 4)
            for (let c = 0; c < 3; c++) sum[c] += data[i + c];
          return sum.map((v) => v / (data.length / 4));
        } catch {
          return null;
        }
      };
      const aux = { matrices: undefined, sample };
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (video.readyState < 2 || video.currentTime === lastTime) return;
        lastTime = video.currentTime;
        const { videoWidth: W, videoHeight: H } = video;
        if (canvas.width !== W) canvas.width = W;
        if (canvas.height !== H) canvas.height = H;
        const now = performance.now();
        const seen = face.detectForVideo(video, now); // everybody in view; necklace.js picks one
        const faces = seen.faceLandmarks;
        aux.matrices = seen.facialTransformationMatrixes;
        // every second frame is enough for the bodies and keeps slower devices smooth
        const bodies =
          body && count++ % 2 === 0
            ? body.detectForVideo(video, now).landmarks
            : undefined;
        ctx.clearRect(0, 0, W, H);
        const state = draw(ctx, faces, bodies, W, H, fitRef.current, now, aux);
        setAutoCovered(draw.covered);
        setFound(state !== "lost");
        setTooClose(state === "back");
      };
      frame();
    }

    function track(landmarker, picture) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      let lastTime = -1;
      let last = [];
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (video.readyState < 2 || video.currentTime === lastTime) return; // only work on NEW camera frames
        lastTime = video.currentTime;
        const { videoWidth: W, videoHeight: H } = video;
        if (canvas.width !== W) canvas.width = W;
        if (canvas.height !== H) canvas.height = H;
        const result = landmarker.detectForVideo(video, performance.now());
        const points = (result.faceLandmarks ?? result.landmarks)?.[0]; // the face tracker uses its own name
        let next = points
          ? config.place(
              points.map((p) => ({
                x: p.x * W,
                y: p.y * H,
                visibility: p.visibility,
              })),
            )
          : [];
        // ease towards the new position to hide landmark jitter
        if (next.length === last.length)
          next = next.map((n, i) => {
            const o = last[i];
            const mix = (k) => o[k] + (n[k] - o[k]) * 0.5;
            return {
              ...n,
              x: mix("x"),
              y: mix("y"),
              w: mix("w"),
              h: n.h && mix("h"),
            };
          });
        last = next;
        setFound(next.length > 0);
        ctx.clearRect(0, 0, W, H);
        const { size, up } = fitRef.current;
        for (const at of next) {
          const s = size / 100;
          const w = at.w * s;
          const h = at.h
            ? at.h * s
            : (w * picture.naturalHeight) / picture.naturalWidth;
          ctx.save();
          ctx.translate(at.x, at.y - (up / 100) * H);
          ctx.rotate(at.angle);
          ctx.drawImage(picture, -w / 2, at.top ? 0 : -h / 2, w, h);
          ctx.restore();
        }
      };
      frame();
    }

    start();
    return () => {
      alive = false;
      stop();
    };
  }, [config, facing, attempt]);

  // floor preview: one finger moves the rug, two fingers resize and turn it
  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onMove = (e) => {
    const all = pointers.current;
    const prev = all.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    all.set(e.pointerId, now);
    const box = boxRef.current.getBoundingClientRect();
    if (!other)
      setRug((r) => ({
        ...r,
        x: clamp(r.x + ((now.x - prev.x) / box.width) * 100, 0, 100),
        y: clamp(r.y + ((now.y - prev.y) / box.height) * 100, 0, 100),
      }));
    else {
      const a = { x: prev.x - other.x, y: prev.y - other.y };
      const b = { x: now.x - other.x, y: now.y - other.y };
      const scale = Math.hypot(b.x, b.y) / (Math.hypot(a.x, a.y) || 1);
      const turned =
        ((Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)) * 180) / Math.PI;
      setRug((r) => ({
        ...r,
        size: clamp(r.size * scale, 20, 160),
        turn: r.turn + turned,
      }));
    }
  };
  const onUp = (e) => pointers.current.delete(e.pointerId);

  const floor = config.kind === "floor";
  const live = status === "live";
  const slider = (label, value, min, max, set) => (
    <label>
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={Math.round(value)}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  );

  const stopDrag = (e) => e.stopPropagation(); // a tap on a button or slider must not start dragging the rug

  return (
    <div
      ref={rootRef}
      className={full ? "rg-try is-full" : "rg-try"}
      data-tryon={live || undefined}
    >
      <div
        ref={boxRef}
        className="rg-try__view"
        onPointerDown={floor ? onDown : undefined}
        onPointerMove={floor ? onMove : undefined}
        onPointerUp={floor ? onUp : undefined}
        onPointerCancel={floor ? onUp : undefined}
      >
        <div className={mirrored ? "rg-try__feed is-mirrored" : "rg-try__feed"}>
          <video ref={videoRef} playsInline muted aria-label={alt} />
          {!floor && <canvas ref={canvasRef} />}
        </div>
        {floor && live && (
          <img
            className="rg-try__rug"
            src={config.image}
            alt={alt}
            draggable={false}
            style={{
              left: `${rug.x}%`,
              top: `${rug.y}%`,
              width: `${rug.size}%`,
              transform: `translate(-50%, -50%) perspective(700px) rotateX(${rug.tilt}deg) rotateZ(${rug.turn}deg)`,
            }}
          />
        )}
        {!live && (
          <div className="rg-try__note" role="status">
            <p>{labels[status]}</p>
            {process.env.NODE_ENV !== "production" && detail && (
              <small dir="ltr" className="rg-try__detail">
                {detail}
              </small>
            )}
            {(status === "denied" ||
              status === "busy" ||
              status === "nocamera" ||
              status === "error") && (
              <button
                type="button"
                className="rg-btn"
                onClick={() => setAttempt((n) => n + 1)}
              >
                {labels.retry}
              </button>
            )}
          </div>
        )}
        {live && (
          <p className="rg-try__hint">
            {floor
              ? labels.floorHint
              : !found
                ? labels[config.model]
                : tooClose
                  ? labels.moveBack
                  : labels.approx}
          </p>
        )}

        {/* like a phone's camera: X in the corner, the other controls in a column at the side */}
        <button
          type="button"
          className="rg-try__btn rg-try__close"
          aria-label={labels.close}
          title={labels.close}
          onPointerDown={stopDrag}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <div className="rg-try__side" onPointerDown={stopDrag}>
          <button
            type="button"
            className="rg-try__btn"
            aria-label={labels.flip}
            title={labels.flip}
            onClick={() =>
              setFacing((f) => (f === "user" ? "environment" : "user"))
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
              <path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5" />
              <circle cx="12" cy="12" r="3" />
              <path d="m18 22-3-3 3-3" />
              <path d="m6 2 3 3-3 3" />
            </svg>
          </button>
          {live && config.id === "necklace" && (
            <button
              type="button"
              className="rg-try__btn"
              aria-label={labels.covered}
              title={labels.covered}
              aria-pressed={covered}
              onClick={() =>
                setFit((f) => ({ ...f, covered: !(f.covered ?? autoCovered) }))
              }
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3a6.5 6.5 0 0 0-6.5 6.5V14c0 2.6 2.2 4.6 6.5 7 4.3-2.4 6.5-4.4 6.5-7V9.5A6.5 6.5 0 0 0 12 3Z" />
                <path d="M9 11a3 3 0 0 1 6 0v1.5a3 3 0 0 1-6 0Z" />
              </svg>
            </button>
          )}
          {live && (
            <button
              type="button"
              className="rg-try__btn"
              aria-label={labels.adjust}
              title={labels.adjust}
              aria-pressed={adjusting}
              onClick={() => setAdjusting((v) => !v)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className="rg-try__btn rg-try__full"
            aria-label={full ? labels.exitFull : labels.full}
            aria-pressed={full}
            title={full ? labels.exitFull : labels.full}
            onClick={() => setFull((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  full
                    ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                    : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
                }
              />
            </svg>
          </button>
        </div>

        {live && adjusting && (
          <div className="rg-try__controls" onPointerDown={stopDrag}>
            {floor ? (
              <>
                {slider(labels.size, rug.size, 20, 160, (size) =>
                  setRug({ ...rug, size }),
                )}
                {slider(labels.turn, rug.turn, -180, 180, (turn) =>
                  setRug({ ...rug, turn }),
                )}
                {slider(labels.tilt, rug.tilt, 0, 80, (tilt) =>
                  setRug({ ...rug, tilt }),
                )}
              </>
            ) : (
              <>
                {slider(labels.size, fit.size, 60, 160, (size) =>
                  setFit({ ...fit, size }),
                )}
                {slider(labels.height, fit.up, -15, 15, (up) =>
                  setFit({ ...fit, up }),
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
