"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { LoaderShape } from "@/components/splash/Loader";
import { LangToggle } from "@/components/ui/LangToggle";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";

/* Same frame numbers as CraftScreen, so the corners do not move when the real page replaces this one. */
const FRAME_SCALE = { landscape: 0.5, portrait: 0.46 };
/** After this long the message changes from "loading" to "still loading", then a button is offered. */
const SLOW_MS = 6000;
const STUCK_MS = 15000;

const COPY = {
  ar: {
    loading: "جارٍ تحميل الحرفة…",
    slow: "ما زلنا نحمّل… لحظات قليلة",
    stuck: "التحميل يستغرق وقتًا أطول من المعتاد",
    retry: "أعد المحاولة",
  },
  en: {
    loading: "Loading the craft…",
    slow: "Still loading… just a moment",
    stuck: "This is taking longer than usual",
    retry: "Try again",
  },
};

/* The logo and the buttons are the real ones and are already in place, so the finished page must not replay their
   entrance. <html data-hl> is held while this screen is mounted and released shortly after (see craft-loading.css). */
let releaseTimer;
function holdArrival() {
  clearTimeout(releaseTimer);
  document.documentElement.dataset.hl = "";
}
function releaseArrival() {
  releaseTimer = setTimeout(() => {
    delete document.documentElement.dataset.hl;
  }, 1500);
}

/**
 * What /hraf/[slug] shows while the craft's data is on the way. It has the shape of the craft page, not of the hub:
 * the real header (logo, back + language buttons) with a placeholder title, then a video stage, a guide with its tabs,
 * and a row of startup cards. Shown by app/hraf/[slug]/loading.jsx.
 */
export function CraftLoading() {
  return (
    <LayoutProvider>
      <LoadingContent />
    </LayoutProvider>
  );
}

function LoadingContent() {
  const { t, lang } = useLanguage();
  const { layout } = useLayout();
  const c = COPY[lang === "en" ? "en" : "ar"];

  const [stage, setStage] = useState(0); // 0 = loading, 1 = still loading, 2 = stuck (offer a retry)
  useEffect(() => {
    const slow = setTimeout(() => setStage(1), SLOW_MS);
    const stuck = setTimeout(() => setStage(2), STUCK_MS);
    return () => {
      clearTimeout(slow);
      clearTimeout(stuck);
    };
  }, []);

  useLayoutEffect(() => {
    holdArrival();
    return releaseArrival;
  }, []);

  const frame = useMemo(() => {
    if (!layout) return null;
    return computeFrame(layout.vw, layout.vh, {
      scale: layout.portrait ? FRAME_SCALE.portrait : FRAME_SCALE.landscape,
    });
  }, [layout]);

  const message = stage === 0 ? c.loading : stage === 1 ? c.slow : c.stuck;

  return (
    <main
      className="rg cl hl"
      aria-busy="true"
      style={frame ? cssVars({ "--fw": `${frame.corner.w}px`, "--fh": `${frame.corner.h}px` }) : undefined}
    >
      <div className="hl-topbar" aria-hidden="true" />

      <div className="rg-wrap">
        {frame &&
          ["tl", "tr", "bl", "br"].map((pos) => (
            <img
              key={pos}
              className={`rg-orn rg-orn--${pos}`}
              src={FRAME_ASSETS.corner[pos]}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              loading={pos === "bl" || pos === "br" ? "lazy" : "eager"}
              width={frame.corner.w}
              height={frame.corner.h}
            />
          ))}

        <div className="rg-page">
          {/* the real header, so the visitor can already go back or switch language; only the title is a placeholder */}
          <header className="rg-head">
            <Link href="/" className="rg-logo-link" prefetch>
              <Image
                className="rg-logo"
                src={ASSETS.logo}
                width={1000}
                height={Math.round(1000 / AR)}
                alt="تراثنا · Turathna"
                sizes="(orientation: portrait) 40vw, 20vw"
                loading="eager"
                fetchPriority="high"
                draggable={false}
              />
            </Link>
            <nav className="rg-bar" aria-label={t.mainNavAria}>
              <Link href="/hraf" className="lang-toggle" prefetch>
                {t.craft.backToCrafts}
              </Link>
              <LangToggle />
            </nav>
            <div className="rg-titlebar" dir="ltr" aria-hidden="true">
              <LotusImg side="l" />
              <span className="hl-line cl-title" />
              <LotusImg side="r" />
            </div>
            <p className="rg-tag" aria-hidden="true">
              <span className="hl-line cl-tag" />
            </p>
          </header>

          {/* 1 · the video stage */}
          <div className="cl-stage" aria-hidden="true">
            <div className="craft__photo cl-video" style={cssVars({ "--i": 0 })} />
          </div>

          <div className="rg-band" aria-hidden="true" />

          {/* 2 · the guide: tabs + a panel of text */}
          <section className="cl-guide" aria-hidden="true">
            <div className="cl-tabs">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="hl-line cl-pill" />
              ))}
            </div>
            <div className="rg-card cl-panel">
              <span className="hl-line cl-h" />
              <span className="hl-line cl-p" style={{ width: "92%" }} />
              <span className="hl-line cl-p" style={{ width: "86%" }} />
              <span className="hl-line cl-p" style={{ width: "58%" }} />
            </div>
          </section>

          <div className="rg-band" aria-hidden="true" />

          {/* 3 · the startups */}
          <section className="cl-cards" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rg-card cl-st">
                <span className="hl-line cl-logo" />
                <span className="hl-line cl-h" />
                <span className="hl-line cl-p" style={{ width: "88%" }} />
                <span className="hl-line cl-p" style={{ width: "64%" }} />
              </div>
            ))}
          </section>
        </div>
      </div>

      <div className="hl-dock">
        <p className="hl-status" role="status" data-stage={stage}>
          <LoaderShape className="hl-lotus" />
          <span key={stage} className="hl-msg">
            {message}
          </span>
        </p>
        {stage === 2 && (
          <button type="button" className="lang-toggle hl-retry" onClick={() => window.location.reload()}>
            {c.retry}
          </button>
        )}
      </div>
    </main>
  );
}

function LotusImg({ side }) {
  return (
    <img
      className={`rg-orn-lotus rg-orn-lotus--${side}`}
      src={CROWN.src}
      width={CROWN.w}
      height={CROWN.h}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}
