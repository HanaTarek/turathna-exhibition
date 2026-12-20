// PLACE AT: src/components/craft/ModelViewer.jsx  (EDITED FILE – replace the existing one)
"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Interactive 3D view of a .glb (drag to turn, pinch / wheel to zoom), built on Google's <model-viewer>.
 * The library is loaded only when this component first appears, so visitors who never open a 3D view never download it.
 * If anything goes wrong (library, file, WebGL) `onError` is called and the parent falls back to the photo.
 * `children` are drawn on top of the viewer (the desktop QR code of a carpet).
 */
export function ModelViewer({ src, poster, alt, dragHint, loadingLabel, children, onError }) {
  const ref = useRef(null);
  const [libReady, setLibReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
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
        />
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
