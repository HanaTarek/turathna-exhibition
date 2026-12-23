"use client";
import { useLanguage } from "@/context/LanguageContext";

/** Placeholder with the shape of the details, shown while ONE product is being fetched. */
export function ProductSkeleton() {
  const { t } = useLanguage();
  return (
    <>
      <div className="rg-dialog__media" aria-hidden="true">
        <span className="rg-skel" />
      </div>
      <div className="rg-dialog__body" role="status">
        <h3 id="rg-dialog-title" className="rg-dialog__title">
          {t.craft.loading}
        </h3>
        {["70%", "100%", "92%", "56%"].map((width) => (
          <span key={width} className="rg-line" style={{ width }} aria-hidden="true" />
        ))}
      </div>
    </>
  );
}

/** A product that no longer exists (`kind="missing"`) or could not be fetched (`kind="error"`, with `onRetry`). */
export function ProductNotice({ kind, onRetry, standalone = false, children }) {
  const Title = standalone ? "h1" : "h3";
  const { t } = useLanguage();
  const r = t.craft;
  return (
    <div className="rg-notice">
      <Title id="rg-dialog-title" className="rg-dialog__title">
        {kind === "missing" ? r.productMissingTitle : r.productErrorTitle}
      </Title>
      <p className="rg-dialog__desc">{kind === "missing" ? r.productMissing : r.productError}</p>
      {onRetry && (
        <button type="button" className="rg-btn" onClick={onRetry}>
          {r.retry}
        </button>
      )}
      {children}
    </div>
  );
}
