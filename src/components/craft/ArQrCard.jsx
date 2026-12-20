// PLACE AT: src/components/craft/ArQrCard.jsx  (NEW FILE)
"use client";
import { useEffect, useState } from "react";
import "@/styles/rug-ar.css";

/**
 * QR code that opens THIS product's page on the visitor's phone (where <model-viewer> offers the AR button).
 * Drawn in the browser by the free `qrcode` package: no external service, nothing leaves the site, and it is loaded
 * only when this card appears.
 *
 * The address comes from NEXT_PUBLIC_SITE_URL when it is set (e.g. https://turathna.example), otherwise from the page
 * the visitor is on. On `localhost` a phone could not open it: it works once the site is deployed (or when
 * NEXT_PUBLIC_SITE_URL points at an HTTPS tunnel / preview address).
 */
export function ArQrCard({ productId, title, hint }) {
  const [qr, setQr] = useState(null);

  useEffect(() => {
    let alive = true;
    const base = (
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin
    ).replace(/\/+$/, "");
    const url = `${base}/products/${encodeURIComponent(productId)}`;
    if (/\/\/(localhost|127\.|192\.168\.|10\.)/.test(base))
      console.warn(
        `[AR] The QR code points at ${base}, which a phone cannot reach. Set NEXT_PUBLIC_SITE_URL to the public https address.`,
      );
    import("qrcode")
      .then((mod) => (mod.default ?? mod).toDataURL(url, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 320,
        color: { dark: "#043238", light: "#ffffff" },
      }))
      .then((data) => alive && setQr(data))
      .catch(() => {}); // no QR is better than a broken one
    return () => {
      alive = false;
    };
  }, [productId]);

  if (!qr) return null;
  return (
    <aside className="rg-ar-qr">
      <img className="rg-ar-qr__img" src={qr} alt={title} draggable={false} />
      <div className="rg-ar-qr__text">
        <strong>{title}</strong>
        <span>{hint}</span>
      </div>
    </aside>
  );
}
