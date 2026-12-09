"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { LoaderShape } from "@/components/splash/Loader";
import { AnnouncementSkeleton, BANNER_HINT_KEY } from "./AnnouncementBanner";
import { LangToggle } from "@/components/ui/LangToggle";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";
import { dirOf } from "@/i18n/translations";

/* Same frame numbers as HrafScreen, so the corners do not move when the real page replaces this one. */
const FRAME_SCALE = { landscape: 0.5, portrait: 0.46 };

/** How many placeholder cards to draw (the real page has one per craft; 3 is what the hub ships with). */
const SKELETON_CARDS = 3;

/** After this long the message changes from "loading" to "still loading": proof that the page is alive. */
const SLOW_MS = 6000;
/** After this long we admit it is slow and offer a button, instead of leaving the visitor staring at a screen. */
const STUCK_MS = 15000;

const COPY = {
  ar: {
    loading: "جارٍ تحميل الحرف…",
    slow: "ما زلنا نحمّل… لحظات قليلة",
    stuck: "التحميل يستغرق وقتًا أطول من المعتاد",
    retry: "أعد المحاولة",
  },
  en: {
    loading: "Loading the crafts…",
    slow: "Still loading… just a moment",
    stuck: "This is taking longer than usual",
    retry: "Try again",
  },
};
const NUM = {
  ar: new Intl.NumberFormat("ar-EG", { minimumIntegerDigits: 2 }),
  en: new Intl.NumberFormat("en", { minimumIntegerDigits: 2 }),
};

/* ---- seamless hand-off to the real page -------------------------------------------------------------
   While this screen is mounted, <html> carries data-hl. hraf-loading.css uses it to switch off the real
   page's entrance animations (header + cards), because the visitor has already "seen" the page arrive: it
   must not fade out and rise again. The flag is released shortly AFTER this screen unmounts, so the real
   page's first frames still see it. The scroll position is carried over too (phones scroll the placeholders). */
let releaseTimer;
let lastScroll = 0;
function holdArrival() {
  clearTimeout(releaseTimer);
  document.documentElement.dataset.hl = "";
}
function releaseArrival() {
  releaseTimer = setTimeout(() => {
    delete document.documentElement.dataset.hl;
  }, 1500);
}
function restoreScroll() {
  const top = lastScroll;
  lastScroll = 0;
  if (top <= 0) return;
  // two frames later the real <main> exists; put it where the placeholder was
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const el = document.querySelector("main.hraf:not(.hl)");
      if (el) el.scrollTop = top;
    }),
  );
}

/**
 * What /hraf shows while its data is on the way.
 *
 * The idea: the visitor must never wonder "is it frozen?". So
 *  1. the real header (logo, title, tagline, back + language buttons) is on screen immediately and works,
 *  2. the cards are drawn as placeholders with the SAME classes and sizes as the real cards, so nothing jumps
 *     when the content arrives,
 *  3. three independent signs of life keep moving: a gold bar along the top edge, a light sweeping over every
 *     card, and a lotus that draws itself in the status pill,
 *  4. the status text escalates (loading → still loading → "longer than usual" + a Try again button).
 */
export function HrafLoading() {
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
  const num = NUM[lang === "en" ? "en" : "ar"];

  // 0 = loading, 1 = still loading, 2 = stuck (offer a retry)
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const slow = setTimeout(() => setStage(1), SLOW_MS);
    const stuck = setTimeout(() => setStage(2), STUCK_MS);
    return () => {
      clearTimeout(slow);
      clearTimeout(stuck);
    };
  }, []);

  // Did the last visit show an announcement banner? Then reserve its room now, so the cards do not jump down when
  // the real page arrives. (The very first visit has no memory of it: that one time there can be a small shift.)
  const [hasBanner, setHasBanner] = useState(false);
  useLayoutEffect(() => {
    try {
      setHasBanner(localStorage.getItem(BANNER_HINT_KEY) === "1");
    } catch {
      /* storage blocked: no placeholder */
    }
  }, []);

  // before the first paint: mark the hand-off, and undo it when the real page takes over
  useLayoutEffect(() => {
    holdArrival();
    return () => {
      releaseArrival();
      restoreScroll();
    };
  }, []);

  const frame = useMemo(() => {
    if (!layout) return null;
    const scale = layout.portrait ? FRAME_SCALE.portrait : FRAME_SCALE.landscape;
    return computeFrame(layout.vw, layout.vh, { scale });
  }, [layout]);

  const message = stage === 0 ? c.loading : stage === 1 ? c.slow : c.stuck;

  return (
    <main
      className="hraf hraf--rg hl"
      aria-busy="true"
      onScroll={(e) => {
        lastScroll = e.currentTarget.scrollTop;
      }}
      style={
        frame
          ? cssVars({ "--fw": `${frame.corner.w}px`, "--fh": `${frame.corner.h}px` })
          : undefined
      }
    >
      {/* sign of life #1: the universal "page is loading" bar along the top edge */}
      <div className="hl-topbar" aria-hidden="true" />

      <div className="rg-wrap">
        {/* same place as the real ribbon: the very top, above the frame */}
        {hasBanner && <AnnouncementSkeleton />}

        <div className="hraf-body">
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

        <div className="hraf-page">
          {/* the real header, identical to the finished page: visitors can already go back or switch language */}
          <header className="rg-head rg-scope">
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
              <Link href="/" className="lang-toggle" prefetch>
                {t.back}
              </Link>
              <LangToggle />
            </nav>
            <div className="rg-titlebar" dir="ltr">
              <img
                className="rg-orn-lotus rg-orn-lotus--l"
                src={CROWN.src}
                width={CROWN.w}
                height={CROWN.h}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
              <h1 className="rg-title" dir={dirOf(lang)}>
                {t.homeTitle}
              </h1>
              <img
                className="rg-orn-lotus rg-orn-lotus--r"
                src={CROWN.src}
                width={CROWN.w}
                height={CROWN.h}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
            </div>
            <p className="rg-tag">{t.homeTag}</p>
          </header>

          {/* placeholder cards: same markup + classes as <CraftCard/>, so sizes match to the pixel */}
          <ul className="crafts" data-count={SKELETON_CARDS} aria-hidden="true">
            {Array.from({ length: SKELETON_CARDS }, (_, i) => (
              <li key={i}>
                <div className="craft" style={cssVars({ "--i": i })}>
                  <span className="craft__media">
                    <span className="craft__photo" />
                    <span className="craft__crown">
                      <img src={CROWN.src} width={CROWN.w} height={CROWN.h} alt="" draggable={false} />
                    </span>
                    <span className="craft__no">{num.format(i + 1)}</span>
                  </span>
                  <span className="craft__text">
                    <span className="hl-line hl-line--label" />
                    <span className="hl-line hl-line--teaser" />
                    <span className="hl-line hl-line--teaser hl-line--short" />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        </div>
      </div>

      {/* floats above the page (position: fixed), so it is visible on a phone without scrolling and adds no layout shift */}
      <div className="hl-dock">
        {/* sign of life #3 + the words. role="status" → screen readers announce each change politely */}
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
