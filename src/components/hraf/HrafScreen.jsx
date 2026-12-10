"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoldDust } from "@/components/layout/GoldDust";
import { LangToggle } from "@/components/ui/LangToggle";
import { Toast, useToast } from "@/components/ui/Toast";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { useIdleReset } from "@/hooks/useIdleReset";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useOpenRoute } from "@/hooks/useOpenRoute";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useWarmMedia } from "@/hooks/useWarmMedia";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";
import { markFeaturedRows } from "@/lib/markFeaturedRows";
import { pick } from "@/lib/pick";
import { dirOf } from "@/i18n/translations";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { CraftCard } from "./CraftCard";

/** Splash-frame scale (1 = the hall's full frame). Portrait screens need it slimmer to leave room for the cards. */
const FRAME_SCALE = { landscape: 0.5, portrait: 0.46 };
/** Below this width the page is a phone: scrolling column, no particle canvas. */
const PHONE_MAX_WIDTH = 640;

/** Video sequence: quiet first, then one clip at a time (card order), a short rest between clips, then it starts over. */
const FIRST_WAIT_MS = 1500; // nothing but photos for this long, before the first clip and after the last one
const BETWEEN_WAIT_MS = 600; // rest between two clips
const MAX_CLIP_MS = 14000; // safety net: a clip that never ends must not freeze the sequence
const NUM = {
  ar: new Intl.NumberFormat("ar-EG", { minimumIntegerDigits: 2 }),
  en: new Intl.NumberFormat("en", { minimumIntegerDigits: 2 }),
};

/** `crafts` = the hub summaries from `getCraftSummaries()` (server side), already sorted.
 *  `announcements` = banner candidates from `getAnnouncements()` ([] = no banner). */
export function HrafScreen({ crafts, announcements = [] }) {
  return (
    <LayoutProvider>
      <HrafContent crafts={crafts} announcements={announcements} />
    </LayoutProvider>
  );
}

/** “حرف تراثنا”: same cream paper, Tajawal type, gold dust and splash frame as the hall, just slimmer. */
function HrafContent({ crafts, announcements }) {
  const { t, lang, setLang } = useLanguage();
  const { layout } = useLayout();
  const router = useRouter();
  const toast = useToast();
  const open = useOpenRoute(toast.show);

  // The cards navigate with router.push, which does not prefetch (a <Link> would). Prefetch every craft page here, so the
  // craft's own loading screen is already known and shows the instant a card is touched.
  useEffect(() => {
    for (const c of crafts) if (c.href?.startsWith("/")) router.prefetch(c.href);
  }, [crafts, router]);

  useWakeLock();
  useWarmMedia(crafts.map((c) => c.cardVideo)); // big screens keep the card clips on the device
  // nobody touching the screen → the next visitor starts at the hall splash, in Arabic
  useIdleReset(
    useCallback(() => {
      setLang("ar");
      router.push("/");
    }, [router, setLang]),
  );

  // video sequence (seqId) + hover override (hoverId): hovering a card stops every clip and plays that card's clip on loop
  const reduced = useReducedMotion();
  const [seqId, setSeqId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const seqRef = useRef(null);
  const cursor = useRef(0); // index into videoIds of the clip that is next in line (wraps; failed clips are skipped)
  const failedRef = useRef(new Set());

  // the slugs that have a clip, in card order
  const videoIds = useMemo(
    () => crafts.filter((c) => c.cardVideo).map((c) => c.slug),
    [crafts],
  );

  useEffect(() => {
    const hasPlayable = () => videoIds.some((v) => !failedRef.current.has(v));
    const takeNext = () => {
      for (let i = 0; i < videoIds.length; i += 1) {
        const idx = (cursor.current + i) % videoIds.length;
        if (!failedRef.current.has(videoIds[idx])) {
          cursor.current = idx + 1;
          return videoIds[idx];
        }
      }
      return null;
    };

    if (reduced || hoverId !== null || !hasPlayable()) return;
    const idle = seqId === null;
    // long quiet period at the start of every round (cursor wrapped to 0), short rest between two clips
    const wait = idle
      ? cursor.current % videoIds.length === 0
        ? FIRST_WAIT_MS
        : BETWEEN_WAIT_MS
      : MAX_CLIP_MS;
    const timer = setTimeout(() => {
      if (!idle) console.warn(`[hraf] clip "${seqRef.current}" did not finish within ${MAX_CLIP_MS / 1000}s: moving on`);
      seqRef.current = idle ? takeNext() : null; // not idle = the safety net: the clip never ended → drop it
      setSeqId(seqRef.current);
    }, wait);
    return () => clearTimeout(timer);
  }, [seqId, hoverId, reduced, videoIds]);

  const handleVideoDone = useCallback((id, didFail) => {
    if (didFail) failedRef.current.add(id);
    if (seqRef.current !== id) return;
    seqRef.current = null;
    setSeqId(null);
  }, []);
  const handleHover = useCallback((id) => {
    setHoverId(id);
    if (id === null) {
      seqRef.current = null; // leaving a card: restart the quiet period instead of resuming mid-clip
      setSeqId(null);
    }
  }, []);
  const activeId = hoverId ?? seqId;

  // symmetry: the middle card(s) of every line are the larger ones (see lib/markFeaturedRows.js). Re-measured whenever the
  // list changes size (rotation, window resize, a card added in Sanity).
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const run = () => markFeaturedRows(list);
    run();
    const ro = new ResizeObserver(run);
    ro.observe(list);
    return () => ro.disconnect();
  }, [crafts.length]);

  const many = crafts.length > 3; // more than three cards: the page scrolls on portrait screens too

  // one computation, shared by the frame and by the CSS (--fw / --fh keep the buttons and the page padding clear of it)
  const frame = useMemo(() => {
    if (!layout) return null;
    const scale = layout.portrait
      ? FRAME_SCALE.portrait
      : FRAME_SCALE.landscape;
    return computeFrame(layout.vw, layout.vh, { scale });
  }, [layout]);

  return (
    <main
      className="hraf hraf--rg"
      data-many={many ? "" : undefined}
      style={
        frame
          ? cssVars({
              "--fw": `${frame.corner.w}px`,
              "--fh": `${frame.corner.h}px`,
            })
          : undefined
      }
    >
      {frame && layout.vw > PHONE_MAX_WIDTH && (
        <div className="hraf-shimmer" aria-hidden="true">
          <div className="sweep" />
        </div>
      )}
      {layout && layout.vw > PHONE_MAX_WIDTH && <GoldDust />}

      <div className="rg-wrap">
        {/* exhibition dates, discounts … (edited in Sanity): a slim ribbon at the very top of the page, above the frame.
            Renders nothing when there is no announcement. */}
        <AnnouncementBanner items={announcements} />

        {/* the frame lives in here, so its top corners start right under the ribbon and the bottom ones end at the page's end */}
        <div className="hraf-body">
        {/* corners like /hraf/[slug]: the top pair is the first thing on the page, the bottom pair only shows at the very end */}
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
          <header className="rg-head rg-scope">
            {/* the logo is a link back to the homepage */}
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
            {/* dir=ltr pins each lotus to its own side in both languages; the title keeps the page direction */}
            <div className="rg-titlebar" dir="ltr">
              <Lotus side="l" />
              <h1 className="rg-title" dir={dirOf(lang)}>
                {t.homeTitle}
              </h1>
              <Lotus side="r" />
            </div>
            <p className="rg-tag">{t.homeTag}</p>
          </header>

          <ul
            ref={listRef}
            className="crafts"
            data-count={crafts.length}
            aria-label={t.craftsAria}
          >
            {crafts.map((c, i) => (
              <li key={c.slug}>
                <CraftCard
                  craft={c}
                  index={i}
                  label={pick(c.label, lang)}
                  teaser={pick(c.teaser, lang)}
                  num={NUM[lang === "en" ? "en" : "ar"].format(i + 1)}
                  play={activeId === c.slug}
                  loop={hoverId === c.slug}
                  onHover={handleHover}
                  onVideoDone={handleVideoDone}
                  onOpen={open} // receives craft.href: null (coming soon) → toast, "/hraf/…" → navigate
                />
              </li>
            ))}
          </ul>

          {/* two gestures, said plainly: a tap opens the story, a press-and-hold shows a short clip of the craft */}
          <p className="hraf__hint">
            <span className="hraf__hintItem">
              <svg
                className="hraf__hand"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
              {t.homeHint}
            </span>
            <span className="hraf__hintDot" aria-hidden="true" />
            <span className="hraf__hintItem">
              <svg
                className="hraf__hold"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
                <circle className="hraf__ring" cx="12" cy="12" r="6" />
                <circle className="hraf__ring hraf__ring--2" cx="12" cy="12" r="9.6" />
              </svg>
              {t.homeHintHold}
            </span>
          </p>
        </div>
        </div>
      </div>
      <Toast visible={toast.visible}>{t.soon}</Toast>
    </main>
  );
}

/** Small decorative lotus beside the title (the card crown, turned to point outwards). */
function Lotus({ side }) {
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
