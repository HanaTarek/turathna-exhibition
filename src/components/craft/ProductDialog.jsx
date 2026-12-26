"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { stopAllCameras } from "@/lib/tryon/camera";

/**
 * The pop-up shell for /products/[productId]. Opened from a craft page, closing it goes BACK in history, so the address
 * returns to the craft page, which stayed mounted (same scroll position and filter). On a full load of the address
 * (reload, shared link) the craft page is drawn behind it by app/products/[productId]/page.jsx, and `closeTo` says where
 * closing leads: that craft page.
 * Uses the native <dialog>: focus is trapped inside, Esc closes it, the page behind cannot be tapped.
 * It stays mounted while its content changes from loading → details / missing / error.
 *
 * The `rg` wrapper only hands the craft page's colour and size tokens to the dialog (see .rg-modal-host).
 */
export function ProductDialog({ children, closeTo }) {
  const router = useRouter();
  const { t } = useLanguage();
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // a clip left playing behind the pop-up would keep talking and stop the kiosk from ever going idle
    document.querySelectorAll("video").forEach((v) => v.pause());
    return stopAllCameras; // removed by navigation: whatever camera was opened inside goes off with it
  }, []);

  return (
    <div className="rg rg-modal-host">
      <dialog
        ref={ref}
        className="rg-dialog"
        aria-labelledby="rg-dialog-title"
        // opened from the craft page: go back to it. Opened directly (reload, shared link) there is no "back": go to `closeTo`
        onClose={() => {
          stopAllCameras(); // X, backdrop, Esc and Android's Back all end up here
          if (closeTo) router.replace(closeTo, { scroll: false });
          else router.back();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close(); // a tap on the dimmed backdrop
        }}
      >
        <div className="rg-dialog__panel">
          <button type="button" className="rg-close" onClick={() => ref.current?.close()} aria-label={t.close}>
            <CloseIcon />
          </button>
          {children}
        </div>
      </dialog>
    </div>
  );
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
