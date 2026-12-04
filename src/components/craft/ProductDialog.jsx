// PLACE AT: src/components/craft/ProductDialog.jsx  (NEW FILE)
"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { ModelViewer } from "./ModelViewer";
import { ProductPhoto } from "./ProductPhoto";
import { StartupMark, StartupQr } from "./StartupsSection";

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k]);

/**
 * One piece in detail: photo ⇄ 3D, what it is made of, who made it and how to order it.
 * Uses the native <dialog>: focus is trapped inside, Esc closes it, the page behind cannot be tapped.
 * Ordering = a QR code to the startup's Instagram (the kiosk never leaves this page); phones also get a direct link.
 * A piece without a startup simply has no "made by" line and no order button.
 * Mounted only while a piece is selected (the parent passes key={product.id}, so every piece starts fresh).
 */
export function ProductDialog({ product, startup, onClose }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const ref = useRef(null);
  const orderRef = useRef(null);
  const [mode, setMode] = useState(product.model ? "3d" : "photo");
  const [modelFailed, setModelFailed] = useState(false);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // opening "how to order" can push it below the fold of a tall dialog: bring it into view
  useEffect(() => {
    if (ordering) orderRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [ordering]);

  const handleModelError = () => {
    setModelFailed(true);
    setMode("photo");
  };

  const name = pick(product.name, lang);
  const startupName = startup ? pick(startup.name, lang) : "";
  const specs = [
    [r.specMaterial, product.specs.material],
    [r.specSize, product.specs.size],
    [r.specTechnique, product.specs.technique],
  ];
  const canSwitch = Boolean(product.model) && !modelFailed;

  return (
    <dialog
      ref={ref}
      className="rg-dialog"
      aria-labelledby="rg-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // a tap on the dimmed backdrop
      }}
    >
      <div className="rg-dialog__panel">
        <button type="button" className="rg-close" onClick={() => ref.current?.close()} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="rg-dialog__media">
          {mode === "3d" && canSwitch ? (
            <ModelViewer
              src={product.model}
              poster={product.image}
              alt={name}
              dragHint={r.drag3d}
              loadingLabel={r.loading3d}
              onError={handleModelError}
            />
          ) : (
            <ProductPhoto product={product} alt={name} sizes="(max-width: 900px) 94vw, 48vw" priority />
          )}

          {canSwitch && (
            <div className="rg-seg" role="group" aria-label={r.viewToggleAria}>
              {[
                ["photo", r.viewPhoto],
                ["3d", r.view3d],
              ].map(([id, text]) => (
                <button
                  key={id}
                  type="button"
                  className={cx("rg-seg__btn", mode === id && "is-on")}
                  aria-pressed={mode === id}
                  onClick={() => {
                    buzz(10);
                    setMode(id);
                  }}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
          {modelFailed && <p className="rg-dialog__warn">{r.error3d}</p>}
        </div>

        <div className="rg-dialog__body">
          <h3 id="rg-dialog-title" className="rg-dialog__title">
            {name}
          </h3>
          {startup && (
            <p className="rg-dialog__by">
              <StartupMark startup={startup} lang={lang} />
              <span>
                {r.madeBy} <strong>{startupName}</strong>
              </span>
            </p>
          )}
          <p className="rg-dialog__desc">{pick(product.desc, lang)}</p>

          <dl className="rg-specs">
            {specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{pick(v, lang)}</dd>
              </div>
            ))}
          </dl>

          {startup && !ordering && (
            <button
              type="button"
              className="rg-btn"
              onClick={() => {
                buzz(15);
                setOrdering(true);
              }}
            >
              {r.order}
            </button>
          )}
          {startup && ordering && (
            <section ref={orderRef} className="rg-order" aria-label={fill(r.orderTitle, { startup: startupName })}>
              <h4 className="rg-order__title">{fill(r.orderTitle, { startup: startupName })}</h4>
              <div className="rg-order__row">
                <StartupQr startup={startup} lang={lang} />
                <ol className="rg-order__steps">
                  <li>{r.orderStep1}</li>
                  <li>{fill(r.orderStep2, { startup: startupName })}</li>
                  <li>{fill(r.orderStep3, { name })}</li>
                </ol>
              </div>
              {startup.handle && (
                <bdi dir="ltr" className="rg-handle">
                  @{startup.handle}
                </bdi>
              )}
              {/* phones only: a kiosk must never navigate away from the exhibition */}
              {startup.url && (
                <a className="rg-btn rg-btn--ghost rg-only-phone" href={startup.url} target="_blank" rel="noopener noreferrer">
                  {r.orderOpen}
                </a>
              )}
              <button type="button" className="rg-link" onClick={() => setOrdering(false)}>
                {r.orderHide}
              </button>
            </section>
          )}
        </div>
      </div>
    </dialog>
  );
}
