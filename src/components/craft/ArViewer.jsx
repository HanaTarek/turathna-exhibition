"use client";
import { useEffect, useRef, useState } from "react";
import "@/styles/rug-ar.css";
import "@/styles/product-try.css";

/**
 * The one 3D viewer for every product. It is also what opens AR: the parent calls viewerRef.current.activateAR()
 * straight from the visitor's tap (browsers refuse to open AR any later than that).
 * onReady(true|false) = the model is loaded and this device can / cannot do AR.
 */
export function ArViewer({ viewerRef, src, poster, alt, placement, shadow, labels, onReady, onError, onArFailed }) {
  const [lib, setLib] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [size, setSize] = useState(""); // real size of the model, e.g. "20 × 35 × 20"
  const cb = useRef({});
  useEffect(() => {
    cb.current = { onReady, onError, onArFailed };
  });

  useEffect(() => {
    let alive = true;
    import("@google/model-viewer")
      .then(() => alive && setLib(true))
      .catch(() => alive && cb.current.onError?.());
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = viewerRef.current;
    if (!lib || !el) return;
    let timer;
    let tries = 0;
    const check = () => {
      if (el.canActivateAR) return cb.current.onReady?.(true);
      if (++tries > 12) return cb.current.onReady?.(false);
      timer = setTimeout(check, 250);
    };
    const load = () => {
      setLoaded(true);
      // the file's own size in metres (glTF units): the same number AR uses
      const d = el.getDimensions?.();
      if (d)
        setSize(
          [d.x, d.y, d.z]
            .map((v) => Math.round(v * 100))
            .filter((cm) => cm >= 3) // leaves out the thickness of a flat carpet
            .join(" × "),
        );
      check();
    };
    const fail = () => cb.current.onError?.();
    const ar = (e) => e.detail?.status === "failed" && cb.current.onArFailed?.();
    el.addEventListener("load", load);
    el.addEventListener("error", fail);
    el.addEventListener("ar-status", ar);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("load", load);
      el.removeEventListener("error", fail);
      el.removeEventListener("ar-status", ar);
    };
  }, [lib, viewerRef]);

  return (
    <div className="rg-3d">
      {lib && (
        <model-viewer
          ref={viewerRef}
          dir="ltr"
          src={src}
          poster={poster || undefined}
          alt={alt}
          camera-controls
          auto-rotate
          disable-pan
          interaction-prompt="none"
          loading="eager"
          shadow-intensity={shadow}
          environment-image="/models/room.hdr"
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement={placement}
          ar-scale="fixed"
        >
          {/* hides the built-in AR button: the "Try on" tab is the only way in */}
          <span slot="ar-button" hidden />
          <div className="rg-ar-scan">{labels.arScan}</div>
          <div className="rg-ar-lost">{labels.arLost}</div>
        </model-viewer>
      )}
      {size && (
        <p className="rg-3d__size" dir="ltr">
          {size} {labels.tryOn?.cm ?? "cm"}
        </p>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {labels.loading3d}
        </p>
      )}
    </div>
  );
}
