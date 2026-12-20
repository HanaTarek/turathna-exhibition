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
export function RugArTry({
  src,
  iosSrc, // optional .usdz
  poster,
  alt,
  label,
  hint,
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
    <div className="rg-artry">
      {libReady && (
        <model-viewer
          ref={ref}
          src={src}
          ios-src={iosSrc || undefined}
          poster={poster || undefined}
          alt={alt}
          camera-controls
          touch-action="pan-y" /* the page can still scroll with a finger on the viewer */
          disable-pan
          camera-orbit="0deg 58deg auto"
          max-camera-orbit="auto 85deg auto" /* never look from under the floor */
          shadow-intensity="1"
          shadow-softness="0.8"
          /* no environment-image: the built-in neutral light keeps carpet colours true; see notes about room.hdr */
          interaction-prompt="none"
          loading="eager"
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement="floor"
          ar-scale="fixed"
          xr-environment
        >
          <button slot="ar-button" type="button" className="rg-ar-btn">
            {label}
          </button>
          {/* shown only inside the WebXR session (styled with [ar-status] / [ar-tracking] in rug-ar.css) */}
          {scanLabel && <div className="rg-ar-scan">{scanLabel}</div>}
          {lostLabel && <div className="rg-ar-lost">{lostLabel}</div>}
        </model-viewer>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {loadingLabel}
        </p>
      )}
      {loaded && (
        <div className="rg-artry__info">
          <p className="rg-artry__hint" role={arFailed ? "alert" : undefined}>
            {arFailed && failedLabel ? failedLabel : hint}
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
