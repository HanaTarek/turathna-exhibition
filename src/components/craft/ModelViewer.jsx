// PLACE AT: src/components/craft/ModelViewer.jsx  (EDITED FILE – replace the existing one)
"use client";
import { useEffect, useRef, useState } from "react";
import "@/styles/rug-ar.css";

/**
 * Interactive 3D view of a .glb (drag to turn, pinch / wheel to zoom), built on Google's <model-viewer>.
 * The library is loaded only when this component first appears, so visitors who never open a 3D view never download it.
 * If anything goes wrong (library, file, WebGL) `onError` is called and the parent falls back to the photo.
 *
 * `ar` (carpets): adds the "view in your room" button. On Android it opens Google Scene Viewer (ARCore), on iPhone / iPad
 * AR Quick Look, both placing the piece flat on the real floor at its real size (the .glb must be in metres, Y-up).
 * <model-viewer> hides the button by itself on devices that cannot do AR (desktops).
 *   - `arSrc` given: the AR uses THIS file (the carpet lying flat) while `src` is what the visitor turns around on the page
 *     (e.g. the carpet standing). The AR file lives in a second, invisible <model-viewer> that only provides the button.
 *   - no `arSrc`: the AR uses `src`, which must then lie flat.
 * `children` are drawn on top of the viewer (the desktop QR code).
 */
export function ModelViewer({
  src,
  arSrc,
  poster,
  alt,
  dragHint,
  loadingLabel,
  ar = false,
  arLabel,
  children,
  onError,
}) {
  const ref = useRef(null);
  const [libReady, setLibReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const arRef = useRef(null);
  const [arBroken, setArBroken] = useState(false);
  const arOnMain = ar && !arSrc; // one file for both: it has to lie flat
  const arOnOwn = ar && Boolean(arSrc) && !arBroken; // a second file, only for the AR
  const errorRef = useRef(onError); // the parent may pass a new function every render; the effects must not restart for that
  useEffect(() => {
    errorRef.current = onError;
  });

  // 1 · load the web component (once per page)
  useEffect(() => {
    let alive = true;
    import("@google/model-viewer")
      .then(() => alive && setLibReady(true))
      .catch(() => alive && errorRef.current?.());
    return () => {
      alive = false;
    };
  }, []);

  // 2 · listen for the model itself
  useEffect(() => {
    const el = ref.current;
    if (!libReady || !el) return;
    const onLoad = () => setLoaded(true);
    const fail = () => errorRef.current?.();
    el.addEventListener("load", onLoad);
    el.addEventListener("error", fail);
    return () => {
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", fail);
    };
  }, [libReady]);

  // 3 · the AR file is optional: if it cannot load, the AR button simply goes away (the 3D view keeps working)
  useEffect(() => {
    const el = arRef.current;
    if (!libReady || !el) return;
    const fail = () => setArBroken(true);
    el.addEventListener("error", fail);
    return () => el.removeEventListener("error", fail);
  }, [libReady, arOnOwn]);

  const AR_ATTRS = {
    ar: true,
    "ar-modes": "scene-viewer webxr quick-look",
    "ar-placement": "floor",
    "ar-scale": "fixed", // a carpet keeps its real size: it must not be pinched bigger or smaller in AR
    "xr-environment": true,
  };

  return (
    <div className="rg-3d">
      {libReady && (
        <model-viewer
          ref={ref}
          src={src}
          poster={poster || undefined}
          alt={alt}
          camera-controls
          auto-rotate
          shadow-intensity="1"
          environment-image="/models/room.hdr"
          interaction-prompt="none"
          loading="eager"
          {...(arOnMain && AR_ATTRS)}
        >
          {arOnMain && (
            <button slot="ar-button" type="button" className="rg-3d__ar">
              {arLabel}
            </button>
          )}
        </model-viewer>
      )}
      {libReady && arOnOwn && (
        <div className="rg-3d__arhost">
          <model-viewer
            ref={arRef}
            src={arSrc}
            alt={alt}
            loading="eager"
            reveal="manual" // loads the flat model for the AR but never draws it
            {...AR_ATTRS}
          >
            <button slot="ar-button" type="button" className="rg-3d__ar">
              {arLabel}
            </button>
          </model-viewer>
        </div>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {loadingLabel}
        </p>
      )}
      {loaded && <p className="rg-3d__hint">{dragHint}</p>}
      {children}
    </div>
  );
}
