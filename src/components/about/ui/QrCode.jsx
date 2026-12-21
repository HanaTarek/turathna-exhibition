"use client";
import { useEffect, useState } from "react";

/** A QR code for `url`, drawn in the browser by the free `qrcode` package (nothing leaves the site; loaded only when shown). */
export function QrCode({ url, label }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then((mod) =>
        (mod.default ?? mod).toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 360, color: { dark: "#03344b", light: "#ffffff" } }),
      )
      .then((data) => alive && setSrc(data))
      .catch(() => {}); // no QR is better than a broken one
    return () => {
      alive = false;
    };
  }, [url]);
  return src ? <img className="ab-qr" src={src} alt={label} width={180} height={180} draggable={false} /> : <span className="ab-qr ab-qr--wait" aria-hidden="true" />;
}
