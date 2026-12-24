"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { resolveTryOn } from "@/lib/tryon/types";
import { useDeviceKind } from "@/hooks/useDeviceKind";
import { ArQrCard } from "./ArQrCard";
import { ArViewer } from "./ArViewer";
import { ProductPhoto } from "./ProductPhoto";
import { StartupMark, StartupQr } from "./StartupsSection";
import { TryOn } from "./TryOn";
import { ScrollHint } from "@/components/ui/ScrollHint";

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k]);

/**
 * One piece in detail: photo ⇄ 3D ⇄ camera try-on, what it is made of, who made it and how to order it.
 * Shared by the pop-up (ProductDialog) and the standalone page (ProductScreen).
 * Ordering = a QR code to the startup's Instagram (the kiosk never leaves this page); phones also get a direct link.
 * Anything the product does not have (description, a spec, a workshop, a 3D file) is simply left out.
 */
/** `standalone` = on the product's own page, where the name is the page heading (in the pop-up it is not). */
export function ProductDetails({ product, standalone = false }) {
  const Title = standalone ? "h1" : "h3";
  const Sub = standalone ? "h2" : "h4";
  const { t, lang } = useLanguage();
  const r = t.craft;
  const { startup } = product;
  const orderRef = useRef(null);
  const [mode, setMode] = useState(product.model ? "3d" : "photo");
  const [modelFailed, setModelFailed] = useState(false);
  const [ordering, setOrdering] = useState(false);

  const tryConfig = useMemo(() => resolveTryOn(product), [product]);
  // Carpets: the "Try it on" tab is AR on a phone (<model-viewer>) and the camera try-on on a desktop, which also shows a QR code.
  const device = useDeviceKind(); // "phone" | "desktop" | null (the browser has not answered yet)
  const isRug = tryConfig?.kind === "floor";
  const mainRef = useRef(null);
  const floorRef = useRef(null);
  const [mainAr, setMainAr] = useState(null); // null = still loading
  const [floorAr, setFloorAr] = useState(null);
  const [choosing, setChoosing] = useState(false); // floor or wall?
  const [note, setNote] = useState("");
  // where the carpet may be placed in AR: set in the Studio, else worked out from the files (a flat AR model → floor + wall)
  const arMode =
    product.arPlacement ??
    (product.arModel && product.model ? "both" : "floor");
  const wallOnly = isRug && arMode === "wall";
  // Furniture and objects: chosen in the Studio, or any 3D piece that is neither a carpet nor something to wear
  const isItem =
    product.tryOn === "item" ||
    (!product.tryOn && !resolveTryOn({ ...product, tryOnImage: "yes" }));

  // opening "how to order" can push it below the fold of a tall dialog: bring it into view
  useEffect(() => {
    if (ordering)
      orderRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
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
  ].filter(([, v]) => pick(v, lang));
  const canSwitch = Boolean(product.model) && !modelFailed;
  const phone = device === "phone";
  // carpets and furniture are tried with AR, wearables with the camera
  const arProduct = canSwitch && (isRug || isItem);
  const floorSrc = isRug ? (product.arModel ?? product.model) : product.model;
  const places = !isRug
    ? [product.arPlacement === "wall" ? "wall" : "floor"]
    : arMode === "both" ? ["floor", "wall"] : [arMode];
  const extraFloor = arProduct && phone && places.includes("floor") && floorSrc !== product.model;
  const arReady = extraFloor
    ? mainAr === null || floorAr === null ? null : mainAr && floorAr
    : mainAr;
  const hasTry = arProduct || (tryConfig && (!isRug || phone));
  const tabs = [
    ["photo", r.viewPhoto],
    canSwitch && ["3d", r.view3d],
    hasTry && ["try", r.viewTry],
  ].filter(Boolean);

  // must run directly inside the tap, or the browser will not open AR
  const launch = (place) => {
    setChoosing(false);
    (place === "floor" && extraFloor ? floorRef : mainRef).current?.activateAR();
  };
  const select = (id) => {
    buzz(10);
    setNote("");
    setChoosing(false);
    if (id !== "try" || !arProduct || !phone) return setMode(id);
    if (arReady === null) return setNote(r.loading3d);
    if (!arReady) {
      if (isRug && !wallOnly && tryConfig) return setMode("try"); // camera preview instead
      return setNote(r.arFailed);
    }
    if (places.length > 1) return setChoosing(true);
    launch(places[0]);
  };
  const showViewer = canSwitch && (mode === "3d" || (arProduct && phone));
  const viewer = {
    alt: name,
    labels: r,
    onArFailed: () => setNote(r.arFailed),
    shadow: isRug ? "0" : "1",
  };

  return (
    <>
      <div className={cx("rg-dialog__media", tabs.length > 1 && "has-tabs")}>
        {tabs.length > 1 && (
          <div className="rg-seg" role="group" aria-label={r.viewToggleAria}>
            {tabs.map(([id, text]) => (
              <button
                key={id}
                type="button"
                className={cx("rg-seg__btn", mode === id && "is-on")}
                aria-pressed={mode === id}
                onClick={() => select(id)}
              >
                {text}
              </button>
            ))}
          </div>
        )}
        <div className="rg-stage">
          {extraFloor && (
            <ArViewer {...viewer} viewerRef={floorRef} src={floorSrc} placement="floor"
              onReady={setFloorAr} onError={() => setFloorAr(false)} />
          )}
          {showViewer && (
            <ArViewer {...viewer} viewerRef={mainRef} src={product.model} poster={product.poster}
              placement={places.includes("wall") ? "wall" : "floor"}
              onReady={setMainAr} onError={handleModelError} />
          )}
          {mode !== "3d" && (
            <div className="pt-cover">
              {mode === "try" && tryConfig && !(arProduct && !phone) ? (
                <TryOn config={tryConfig} alt={name} labels={r.tryOn} onClose={() => setMode("photo")} />
              ) : (
                <ProductPhoto product={product} alt={name} sizes="(max-width: 900px) 94vw, 60vw" priority />
              )}
              {mode === "try" && arProduct && !phone && (
                <ArQrCard productId={product.id} title={r.arQrTitle} hint={r.arQrHint} />
              )}
            </div>
          )}
          {choosing && (
            <div className="pt-sheet" role="group" aria-label={r.arPlaceOn}>
              <p>{r.arPlaceOn}</p>
              <button type="button" onClick={() => launch("floor")}>{r.arFloor}</button>
              <button type="button" onClick={() => launch("wall")}>{r.arWall}</button>
              <button type="button" onClick={() => setChoosing(false)}>{t.close}</button>
            </div>
          )}
          {note && <p className="rg-dialog__warn" role="status" style={{ zIndex: 9 }}>{note}</p>}
          {modelFailed && mode === "photo" && (
            <p className="rg-dialog__warn">{r.error3d}</p>
          )}
        </div>
      </div>

      <div className="rg-dialog__body">
        <Title id="rg-dialog-title" className="rg-dialog__title">
          {name}
        </Title>
        {startup && (
          <p className="rg-dialog__by">
            <StartupMark startup={startup} lang={lang} />
            <span>
              {r.madeBy} <strong>{startupName}</strong>
            </span>
          </p>
        )}
        {pick(product.desc, lang) && (
          <p className="rg-dialog__desc">{pick(product.desc, lang)}</p>
        )}

        {specs.length > 0 && (
          <dl className="rg-specs">
            {specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{pick(v, lang)}</dd>
              </div>
            ))}
          </dl>
        )}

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
          <section
            ref={orderRef}
            className="rg-order"
            aria-label={fill(r.orderTitle, { startup: startupName })}
          >
            <Sub className="rg-order__title">
              {fill(r.orderTitle, { startup: startupName })}
            </Sub>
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
              <a
                className="rg-btn rg-btn--ghost rg-only-phone"
                href={startup.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {r.orderOpen}
              </a>
            )}
            <button
              type="button"
              className="rg-link"
              onClick={() => setOrdering(false)}
            >
              {r.orderHide}
            </button>
          </section>
        )}
        <ScrollHint />
      </div>
    </>
  );
}
