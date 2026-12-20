// PLACE AT: src/components/craft/RugArTry.jsx  (NEW FILE)
"use client";
import { useEffect, useRef, useState } from "react";
import "@/styles/rug-ar.css";

/** Google Scene Viewer (Android), opened directly: the same call <model-viewer> makes, but with the file's own public address. */
function openSceneViewer(fileUrl, title) {
  const params = new URLSearchParams({
    file: fileUrl,
    mode: "ar_preferred", // AR when the phone can, a plain 3D view when it cannot
    resizable: "false", // a carpet keeps its real size
    disable_occlusion: "true",
    title,
  });
  const back = encodeURIComponent(window.location.href);
  window.location.href =
    `intent://arvr.google.com/scene-viewer/1.0?${params}` +
    `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;` +
    `S.browser_fallback_url=${back};end;`;
}

/**
 * The "Try it on" tab of a carpet ON A PHONE: the carpet lying flat, with a "View in your room" button
 * (Google Scene Viewer on Android, AR Quick Look on iPhone / iPad: the carpet is placed on the real floor at its real size).
 * Android opens Scene Viewer directly with `arUrl` (the file's public address on Sanity's CDN); iPhone / iPad use <model-viewer>. `src` must be the carpet LYING FLAT, in metres, Y-up.
 *
 * If this phone / browser cannot do AR (no ARCore, an in-app browser…), or the file cannot load, `onUnavailable` is called
 * and the parent shows the usual camera try-on instead, so the tab is never a dead end.
 * Some failures cannot be seen from the page (the phone's AR app opens and closes, or the browser just comes back), so a
 * small "AR not opening? use the camera preview" button lets the visitor switch by hand.
 */
export function RugArTry({
  src,
  arUrl,
  poster,
  alt,
  label,
  hint,
  altLabel,
  loadingLabel,
  onUnavailable,
}) {
  // Android: our own button opens Scene Viewer with the file's direct address. iPhone / iPad: the button of <model-viewer> (AR Quick Look).
  const [android] = useState(
    () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent),
  );
  const ref = useRef(null);
  const [libReady, setLibReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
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
    // <model-viewer> works out by itself whether AR is possible; once the model is in, give it ~3 s to say yes
    const check = () => {
      if (android || el.canActivateAR) return;
      if (++tries > 12) return giveUp.current?.();
      timer = setTimeout(check, 250);
    };
    const onLoad = () => {
      setLoaded(true);
      check();
    };
    const fail = () => giveUp.current?.();
    el.addEventListener("load", onLoad);
    el.addEventListener("error", fail);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", fail);
    };
  }, [libReady, android]);

  return (
    <div className="rg-artry">
      {libReady && (
        <model-viewer
          ref={ref}
          src={src}
          poster={poster || undefined}
          alt={alt}
          camera-controls
          camera-orbit="0deg 58deg auto"
          shadow-intensity="1"
          environment-image="/models/room.hdr"
          interaction-prompt="none"
          loading="eager"
          {...(!android && {
            ar: true,
            "ar-modes": "scene-viewer webxr quick-look",
            "ar-placement": "floor",
            "ar-scale": "fixed",
            "xr-environment": true,
          })}
        >
          {!android && (
            <button slot="ar-button" type="button" className="rg-ar-btn">
              {label}
            </button>
          )}
        </model-viewer>
      )}
      {android && loaded && (
        <button
          type="button"
          className="rg-ar-btn"
          onClick={() =>
            openSceneViewer(new URL(arUrl || src, window.location.href).href, alt)
          }
        >
          {label}
        </button>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {loadingLabel}
        </p>
      )}
      {loaded && (
        <div className="rg-artry__info">
          <p className="rg-artry__hint">{hint}</p>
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
