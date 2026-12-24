"use client";
import { useEffect, useRef, useState } from "react";
import { useDeviceKind } from "@/hooks/useDeviceKind";
import { ArQrCard } from "./ArQrCard";
import "@/styles/item-viewer.css";

/**
 * Furniture and home items (tables, vases, boxes, bags…): turn it in 3D, and on a phone place it in your room at real size.
 * One viewer for every .glb; rugs and wearables have their own code and never come here.
 */
const TEXT = {
  ar: {
    place: "ضعه في غرفتك",
    qrTitle: "ضعها في غرفتك",
    qrHint: "امسح الرمز بهاتفك",
  },
  en: {
    place: "Place in your room",
    qrTitle: "Place it in your room",
    qrHint: "Scan with your phone to try it",
  },
};

export function ItemViewer({
  product,
  lang,
  alt,
  dragHint,
  loadingLabel,
  onError,
}) {
  const ref = useRef(null);
  const [libReady, setLibReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const device = useDeviceKind();
  const text = TEXT[lang === "en" ? "en" : "ar"];
  const errorRef = useRef(onError);
  useEffect(() => {
    errorRef.current = onError;
  });

  useEffect(() => {
    let alive = true;
    import("@google/model-viewer")
      .then(() => alive && setLibReady(true))
      .catch(() => alive && errorRef.current?.());
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!libReady || !el) return;
    const onLoad = () => setLoaded(true);
    const onFail = () => errorRef.current?.();
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onFail);
    return () => {
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onFail);
    };
  }, [libReady]);

  return (
    <div className="rg-3d">
      {libReady && (
        <model-viewer
          dir="ltr"
          disable-pan
          ref={ref}
          src={product.model}
          poster={product.poster || undefined}
          alt={alt}
          camera-controls
          auto-rotate
          shadow-intensity="1"
          environment-image="/models/room.hdr"
          interaction-prompt="none"
          loading="eager"
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement={product.arPlacement === "wall" ? "wall" : "floor"}
          ar-scale="fixed"
        >
          {/* model-viewer shows this only on devices that can do AR */}
          <button
            slot="ar-button"
            type="button"
            className="item-ar-btn"
            dir={lang === "en" ? "ltr" : "rtl"}
          >
            {text.place}
          </button>
        </model-viewer>
      )}
      {!loaded && (
        <p className="rg-3d__status" role="status">
          {loadingLabel}
        </p>
      )}
      {loaded && <p className="rg-3d__hint">{dragHint}</p>}
      {device === "desktop" && (
        <ArQrCard
          productId={product.id}
          title={text.qrTitle}
          hint={text.qrHint}
        />
      )}
    </div>
  );
}
