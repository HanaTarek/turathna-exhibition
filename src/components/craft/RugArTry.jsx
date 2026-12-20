// REPLACE: src/components/craft/RugArTry.jsx   (v2: uses <model-viewer>'s own AR on every phone, like modelviewer.dev)
"use client";
import { useEffect, useRef, useState } from "react";
import "@/styles/rug-ar.css";

/**
 * The carpet lying flat + a "View in your room" button, on Android AND iPhone/iPad, all through <model-viewer>'s built-in AR:
 *   Android Chrome → WebXR (AR inside the browser, no re-download, no other app involved)
 *                    → Scene Viewer only if WebXR is not possible
 *   iPhone / iPad  → AR Quick Look (USDZ is generated automatically, or pass iosSrc)
 * `src` must be on OUR address (the /sanity-models rewrite), the carpet LYING FLAT, in metres, Y-up.
 * If AR cannot work, or fails to start, `onUnavailable` hands over to the camera try-on, so the tab is never a dead end.
 */
// small line icons (currentColor): a rug lying in perspective / a frame hanging on a wall
function FloorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M7 8h13l-3 9H4z" />
      <path d="M9.2 11h8.4M8.2 14h8.4" />
    </svg>
  );
}
function WallIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="6" y="3.5" width="12" height="17" rx="1.2" />
      <path d="M9.5 8h5M9.5 11.5h5M9.5 15h5" />
    </svg>
  );
}

export function RugArTry({
  src, // the carpet LYING FLAT (floor)
  wallSrc, // optional: the carpet STANDING upright, front facing +Z (wall). Usually product.model
  mode = "floor", // "floor" | "wall" | "both"
  floorLabel = "Floor",
  wallLabel = "Wall",
  iosSrc, // optional .usdz
  poster,
  alt,
  label,
  hint,
  hintWall, // optional: hint while "On the wall" is chosen
  placeLabel = "Where to place it",
  altLabel,
  loadingLabel,
  failedLabel, // optional: "AR did not start on this phone"
  scanLabel, // optional: "Move your phone slowly to find the floor" (shown while AR starts, WebXR only)
  lostLabel, // optional: "Tracking lost: move your phone slowly"
  onUnavailable,
}) {
  const ref = useRef(null);
  const [libReady, setLibReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [arFailed, setArFailed] = useState(false);
  const [placement, setPlacement] = useState(
    mode === "wall" ? "wall" : "floor",
  );
  const canToggle = mode === "both" && Boolean(wallSrc) && wallSrc !== src;
  const modelSrc = placement === "wall" ? wallSrc || src : src;
  const giveUp = useRef(onUnavailable);
  useEffect(() => {
    giveUp.current = onUnavailable;
  });

  useEffect(() => {
    let alive = true;
    import("@google/model-viewer")
      .then(() => alive && setLibReady(true))
      .catch(() => alive && giveUp.current?.());
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!libReady || !el) return;
    let timer = 0;
    let tries = 0;
    // once the model is in, give the element ~3 s to say whether AR is possible here
    const check = () => {
      if (el.canActivateAR) return;
      if (++tries > 12) return giveUp.current?.();
      timer = setTimeout(check, 250);
    };
    const onLoad = () => {
      setLoaded(true);
      check();
    };
    const onFail = () => giveUp.current?.();
    // 'failed' = the AR session could not start (tracking, permission, bad file…)
    const onAr = (e) => {
      if (e.detail?.status === "failed") setArFailed(true);
      else if (e.detail?.status === "session-started") setArFailed(false);
    };
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onFail);
    el.addEventListener("ar-status", onAr);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onFail);
      el.removeEventListener("ar-status", onAr);
    };
  }, [libReady]);

  return (
    <div className={"rg-artry" + (canToggle ? " has-arplace" : "")}>
      {libReady && (
        <model-viewer
          ref={ref}
          src={modelSrc}
          ios-src={placement === "floor" ? iosSrc || undefined : undefined}
          poster={poster || undefined}
          alt={alt}
          camera-controls
          touch-action="pan-y" /* the page can still scroll with a finger on the viewer */
          disable-pan
          camera-orbit="0deg 58deg auto"
          max-camera-orbit="auto 85deg auto" /* never look from under the floor */
          shadow-intensity="0" /* a flat rug on the AR floor plane flickers (z-fighting) when a shadow plane lies in the same spot */
          /* no environment-image: the built-in neutral light keeps carpet colours true; see notes about room.hdr */
          interaction-prompt="none"
          loading="eager"
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement={placement}
          ar-scale="fixed" /* real size. Remove this line to let visitors pinch-resize */
          /* xr-environment removed on purpose: its live light estimate can flicker and costs GPU on mid-range phones */
        >
          <button slot="ar-button" type="button" className="rg-ar-btn">
            {label}
          </button>
          {/* shown only inside the WebXR session (styled with [ar-status] / [ar-tracking] in rug-ar.css) */}
          {scanLabel && <div className="rg-ar-scan">{scanLabel}</div>}
          {lostLabel && <div className="rg-ar-lost">{lostLabel}</div>}
        </model-viewer>
      )}
      {canToggle && (
        <div className="rg-arplace" role="group" aria-label={placeLabel}>
          {[
            ["floor", floorLabel, FloorIcon],
            ["wall", wallLabel, WallIcon],
          ].map(([id, text, Icon]) => (
            <button
              key={id}
              type="button"
              className={"rg-arplace__btn" + (placement === id ? " is-on" : "")}
              aria-pressed={placement === id}
              onClick={() => setPlacement(id)}
            >
              <Icon />
              <span>{text}</span>
            </button>
          ))}
        </div>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {loadingLabel}
        </p>
      )}
      {loaded && (
        <div className="rg-artry__info">
          <p className="rg-artry__hint" role={arFailed ? "alert" : undefined}>
            {arFailed && failedLabel
              ? failedLabel
              : placement === "wall" && hintWall
                ? hintWall
                : hint}
          </p>
          <button
            type="button"
            className="rg-artry__alt"
            onClick={() => giveUp.current?.()}
          >
            {altLabel}
          </button>
        </div>
      )}
    </div>
  );
}
