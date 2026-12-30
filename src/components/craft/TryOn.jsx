"use client";
import { shoulderShare } from "@/lib/tryon/types";
import { useEffect, useRef, useState } from "react";
import {
  cameraStatus,
  openCamera,
  stopAllCameras,
  stopStream,
} from "@/lib/tryon/camera";
import { loadLandmarker } from "@/lib/tryon/landmarker";
import { createNecklace } from "@/lib/tryon/necklace";
import { drawEarring, prepareEarring } from "@/lib/tryon/earrings";

const IDLE_CLOSE_MS = 3 * 60 * 1000; // kiosk: never leave the camera on for a visitor who walked away
const START = { x: 50, y: 70, size: 70, turn: 0, tilt: 60 };
// 3D rug (lib/tryon/rug3d.js): size = % of the model's real size, turn = degrees, tilt = camera angle (0 = looking straight down)
const START_3D = { size: 100, turn: 0, tilt: 50 };
// the necklace looks for up to 3 people (so it can pick the closest one and match shoulders to the right face) and accepts
// weaker detections, which keeps it on during fast movement.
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
  const live3d = status === "live";
  const [mirrored, setMirrored] = useState(config.facing === "user");
  const [found, setFound] = useState(true);
  const [tooClose, setTooClose] = useState(false);
  const [adjusting, setAdjusting] = useState(config.id !== "necklace"); // the sliders panel
  const [detail, setDetail] = useState(""); // the browser's own error, shown to developers only
  const [full, setFull] = useState(false);
  const [shift, setShift] = useState({ x: 0, y: 0 }); // how far the visitor dragged the adjust panel from its place at the bottom
  const panelRef = useRef(null);
  const grab = useRef(null);
  // a rug WITH a 3D model is drawn in 3D on the floor; without one (or if the model fails) the old flat picture is used
  const wants3d = config.kind === "floor" && Boolean(config.rugModel);
  const [rugState, setRugState] = useState(wants3d ? "loading" : "off"); // off | loading | ready | failed
  const solid = wants3d && rugState !== "failed";
  const [rug, setRug] = useState(wants3d ? START_3D : START);
  const [dims, setDims] = useState(null); // real size of the 3D rug in metres
  const rugCanvasRef = useRef(null);
  const engineRef = useRef(null);
  const [fit, setFit] = useState({ size: 100, up: 0 });
  const fitRef = useRef(fit);
  const viewRef = useRef(null);
  const pointers = useRef(new Map());
  const rootRef = useRef(null);
  const closeRef = useRef(onClose);
  // every way of closing goes through here: the camera goes off at once, then React removes the view
  const shutDown = () => {
    stopAllCameras();
    closeRef.current();
  };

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
    const release = () => {
      stopAllCameras();
      closeRef.current();
    };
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

  // idle visitor, app / tab switched or screen locked, Back / Forward, page left
  useEffect(() => {
    let timer;
    const close = () => {
      stopAllCameras();
      closeRef.current();
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(close, IDLE_CLOSE_MS);
    };
    const hidden = () => document.hidden && close();
    arm();
    document.addEventListener("pointerdown", arm, true);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("popstate", close);
    window.addEventListener("pagehide", close);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", arm, true);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("popstate", close);
      window.removeEventListener("pagehide", close);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    let stream;
    let raf;
    let watchdog;
    const video = videoRef.current;
    const stop = () => {
      cancelAnimationFrame(raf);
      clearTimeout(watchdog);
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
        // a stuck phone camera can open "successfully" and never send a picture: don't leave a black screen
        watchdog = setTimeout(() => {
          if (!alive || video.currentTime > 0) return;
          stop();
          setStatus("busy");
        }, 6000);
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
      // the average colour of the camera picture, a few times a second: the necklace is darkened / tinted to match it
      const tiny = document.createElement("canvas");
      tiny.width = 32;
      tiny.height = 18;
      const tinyCtx = tiny.getContext("2d", { willReadFrequently: true });
      let ambient = null;
      let ambientAt = -Infinity;
      const getAmbient = (now) => {
        if (now - ambientAt < 300) return ambient;
        ambientAt = now;
        try {
          tinyCtx.drawImage(video, 0, 0, tiny.width, tiny.height);
          const { data } = tinyCtx.getImageData(0, 0, tiny.width, tiny.height);
          const sum = [0, 0, 0];
          for (let i = 0; i < data.length; i += 4)
            for (let c = 0; c < 3; c++) sum[c] += data[i + c];
          ambient = sum.map((v) => v / (data.length / 4));
        } catch {
          ambient = null;
        }
        return ambient;
      };
      const aux = { matrices: undefined, ambient: getAmbient };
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
      let earring; // the trimmed cut-out, made on the first frame
      // clothes: drop the empty border around the cut-out, or the piece is drawn smaller and lower than the body
      const art =
        config.id === "top" || config.id === "dress"
          ? prepareEarring(picture).art
          : picture;
      const shape =
        art === picture
          ? {}
          : {
              shoulderShare: shoulderShare(art),
              aspect: art.height / art.width,
            };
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
                z: (p.z ?? 0) * W,
                visibility: p.visibility,
              })),
              { ...config, ...shape },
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
              w: n.w && mix("w"),
              h: n.h && mix("h"),
            };
          });
        last = next;
        setFound(next.length > 0);
        ctx.clearRect(0, 0, W, H);
        const { size, up } = fitRef.current;
        if (config.id === "earrings") {
          earring ??= prepareEarring(picture);
          const mirrored =
            stream?.getVideoTracks()[0]?.getSettings().facingMode !==
            "environment";
          for (const at of next)
            drawEarring(ctx, earring, at, {
              scale: size / 100,
              up: (up / 100) * H,
              faces: config.faces,
              mirrored,
            });
          return;
        }
        for (const at of next) {
          const s = size / 100;
          const w = at.w * s;
          const h = at.h ? at.h * s : (w * art.height) / art.width;
          ctx.save();
          ctx.translate(at.x, at.y - (up / 100) * H);
          ctx.rotate(at.angle);
          ctx.drawImage(art, -w / 2, at.top ? 0 : -h / 2, w, h);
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

  // 3D rug: start the engine once the camera is live, give everything back when we go away
  const modelUrl = config.rugModel;
  useEffect(() => {
    if (!wants3d || !live3d) return;
    let alive = true;
    let engine;
    import("@/lib/tryon/rug3d")
      .then(({ createRug3D }) => createRug3D(rugCanvasRef.current, modelUrl))
      .then((made) => {
        if (!alive) return made.dispose();
        engine = made;
        engineRef.current = made;
        made.setView(viewRef.current);
        setDims(made.dimensions());
        setRugState("ready");
      })
      .catch((e) => {
        console.warn("[try-on] 3D rug failed", e);
        if (!alive) return;
        setRugState("failed");
        setRug(START); // the flat picture has its own ranges
      });
    return () => {
      alive = false;
      engineRef.current = null;
      engine?.dispose();
      setRugState((st) => (st === "failed" ? st : "loading")); // a new engine is made next time the camera is live
    };
  }, [wants3d, live3d, modelUrl]);

  // the sliders / gestures → the engine
  useEffect(() => {
    viewRef.current = rug;
    if (rugState === "ready") engineRef.current?.setView(rug);
  }, [rug, rugState]);

  // the canvas follows the size of the box (rotating a phone, full screen, resizing the window)
  useEffect(() => {
    const canvas = rugCanvasRef.current;
    if (!canvas || rugState !== "ready") return;
    const watch = new ResizeObserver(() => engineRef.current?.resize());
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [rugState]);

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
    if (solid && rugState === "ready") {
      // 3D: one finger drags the rug ACROSS THE FLOOR, two fingers resize and turn it
      if (!other)
        engineRef.current?.moveBy(
          { x: prev.x - box.left, y: prev.y - box.top },
          { x: now.x - box.left, y: now.y - box.top },
        );
      else {
        const a = { x: prev.x - other.x, y: prev.y - other.y };
        const b = { x: now.x - other.x, y: now.y - other.y };
        const scale = Math.hypot(b.x, b.y) / (Math.hypot(a.x, a.y) || 1);
        const turned =
          ((Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)) * 180) / Math.PI;
        setRug((r) => ({
          ...r,
          size: clamp(r.size * scale, 30, 250),
          turn: wrap(r.turn + turned),
        }));
      }
      return;
    }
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
  // desktop: the mouse wheel resizes the 3D rug
  const onWheel = (e) => {
    if (!solid || rugState !== "ready") return;
    setRug((r) => ({
      ...r,
      size: clamp(r.size * (e.deltaY < 0 ? 1.06 : 0.94), 30, 250),
    }));
  };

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

  // "Adjust the necklace" / "Adjust the rug" say what they change; anything else keeps the generic "Adjust fit"
  const adjustLabel =
    (config.id === "necklace"
      ? labels.adjustNecklace
      : floor
        ? labels.adjustRug
        : null) ?? labels.adjust;

  const stopDrag = (e) => e.stopPropagation(); // a tap on a button or slider must not start dragging the rug

  // the adjust panel is moved by its title bar, and can never be dragged out of the camera picture
  const grabDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const panel = panelRef.current.getBoundingClientRect();
    const view = boxRef.current.getBoundingClientRect();
    grab.current = {
      x: e.clientX,
      y: e.clientY,
      from: shift,
      minX: shift.x - (panel.left - view.left),
      maxX: shift.x + (view.right - panel.right),
      minY: shift.y - (panel.top - view.top),
      maxY: shift.y + (view.bottom - panel.bottom),
    };
  };
  const grabMove = (e) => {
    const g = grab.current;
    if (!g) return;
    setShift({
      x: clamp(g.from.x + e.clientX - g.x, g.minX, g.maxX),
      y: clamp(g.from.y + e.clientY - g.y, g.minY, g.maxY),
    });
  };
  const grabUp = () => {
    grab.current = null;
  };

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
        onWheel={floor ? onWheel : undefined}
      >
        <div className={mirrored ? "rg-try__feed is-mirrored" : "rg-try__feed"}>
          <video ref={videoRef} playsInline muted aria-label={alt} />
          {!floor && <canvas ref={canvasRef} />}
        </div>
        {floor && live && !solid && config.image && (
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
        {solid && live && (
          <canvas
            ref={rugCanvasRef}
            className="rg-try__rug3d"
            aria-label={alt}
            data-ready={rugState === "ready" || undefined}
          />
        )}
        {solid && live && rugState === "loading" && (
          <p className="rg-try__loading" role="status">
            {labels.loadingRug ?? labels.starting}
          </p>
        )}
        {floor && live && !solid && !config.image && (
          <div className="rg-try__note" role="status">
            <p>{labels.error}</p>
          </div>
        )}
        {!live && (
          <div className="rg-try__note" role="status">
            <p>{labels[status]}</p>
            {detail &&
              (process.env.NODE_ENV !== "production" ||
                window.location.search.includes("debug")) && (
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
        {/* top bar: "Close camera" (a labelled navy pill, so it can't be mistaken for the pop-up's own round cream X) + the hint */}
        <div className="rg-try__top">
          <button
            type="button"
            className="rg-try__pill rg-try__close"
            aria-label={labels.close}
            onPointerDown={stopDrag}
            onClick={shutDown}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m2 2 20 20M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14M9.5 4h5L16 7h3a2 2 0 0 1 2 2v7.5M14.1 14.1a3 3 0 1 1-4.2-4.2" />
            </svg>
            <span>{labels.close}</span>
          </button>
          {live && (
            <p className="rg-try__hint">
              {floor
                ? solid
                  ? (labels.floorHint3d ?? labels.floorHint)
                  : labels.floorHint
                : !found
                  ? labels[config.model]
                  : tooClose
                    ? labels.moveBack
                    : labels.approx}
            </p>
          )}
        </div>

        {solid && rugState === "ready" && dims && (
          <p className="rg-try__dim" dir="ltr">
            {Math.round(dims.w * rug.size)} × {Math.round(dims.d * rug.size)}{" "}
            {labels.cm ?? "cm"}
          </p>
        )}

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
          <button
            type="button"
            className="rg-try__btn rg-try__full"
            aria-label={full ? labels.exitFull : labels.full}
            aria-pressed={full}
            title={full ? labels.exitFull : labels.full}
            onClick={() => {
              setFull((v) => !v);
              setShift({ x: 0, y: 0 });
            }}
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

        {/* second row, under "Close camera": a gold pill with words + symbol; it opens / closes the sliders panel under it */}
        {live && (
          <button
            type="button"
            className="rg-try__pill rg-try__adjust"
            aria-pressed={adjusting}
            aria-expanded={adjusting}
            onPointerDown={stopDrag}
            onClick={() => {
              setAdjusting((v) => !v);
              setShift({ x: 0, y: 0 });
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
            </svg>
            <span>{adjustLabel}</span>
          </button>
        )}

        {live && adjusting && (
          <div
            ref={panelRef}
            className="rg-try__controls"
            role="group"
            aria-label={adjustLabel}
            style={{ transform: `translate(${shift.x}px, ${shift.y}px)` }}
            onPointerDown={stopDrag}
          >
            <div
              className="rg-try__grab"
              title={labels.dragPanel}
              onPointerDown={grabDown}
              onPointerMove={grabMove}
              onPointerUp={grabUp}
              onPointerCancel={grabUp}
            >
              <span className="rg-try__grip" aria-hidden="true" />
              <span className="rg-try__grabtitle">{adjustLabel}</span>
              <button
                type="button"
                className="rg-try__x"
                aria-label={labels.closePanel}
                title={labels.closePanel}
                onPointerDown={(e) => e.stopPropagation()} // pressing X must not start a drag
                onClick={() => setAdjusting(false)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            {floor ? (
              <>
                {slider(
                  labels.size,
                  rug.size,
                  solid ? 30 : 20,
                  solid ? 250 : 160,
                  (size) => setRug({ ...rug, size }),
                )}
                {slider(labels.turn, rug.turn, -180, 180, (turn) =>
                  setRug({ ...rug, turn }),
                )}
                {slider(labels.tilt, rug.tilt, solid ? 10 : 0, 80, (tilt) =>
                  setRug({ ...rug, tilt }),
                )}
              </>
            ) : (
              <>
                {slider(
                  labels.size,
                  fit.size,
                  50,
                  ["earrings", "top", "dress"].includes(config.id) ? 250 : 160,
                  (size) => setFit({ ...fit, size }),
                )}
                {slider(
                  labels.height,
                  fit.up,
                  ["top", "dress"].includes(config.id) ? -30 : -15,
                  ["top", "dress"].includes(config.id) ? 30 : 15,
                  (up) => setFit({ ...fit, up }),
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
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180; // keeps the "turn" slider inside -180…180
