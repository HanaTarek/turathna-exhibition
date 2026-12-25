// PLACE AT: src/components/craft/CraftScreen.jsx  (NEW FILE – replaces components/rugs/RugsScreen.jsx)
"use client";
import { useArrival } from "@/hooks/useArrival";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useMemo } from "react";
import { SiteNav } from "@/components/ui/SiteNav";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { dirOf } from "@/i18n/translations";
import { useIdleReset } from "@/hooks/useIdleReset";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useWarmMedia } from "@/hooks/useWarmMedia";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";
import { pick } from "@/lib/pick";
import { ROUND_TEXT, yearText } from "@/i18n/rounds";
import { CraftGuide } from "./CraftGuide";
import { guideTabs } from "./guideTabs";
import { useRoundStatus } from "@/components/ui/RoundStatus";
import { SectionHead } from "./SectionHead";
import { ProductsSection } from "./ProductsSection";
import { StartupsSection } from "./StartupsSection";
import { VideoShowcase } from "./VideoShowcase";
import { ScrollHint } from "@/components/ui/ScrollHint";

/** Same slim ornamental corners as the crafts hub. */
const FRAME_SCALE = { landscape: 0.5, portrait: 0.46 };
/** Below this width the page is a phone: no particle canvas. */
const PHONE_MAX_WIDTH = 640;
/** This page is long and has videos to watch: give the visitor longer than the hall before sending the screen back. */
const IDLE_MS = 90_000;
/** True while any clip on the page is playing: nobody is "away" while watching. */
const isVideoPlaying = () =>
  Array.from(document.querySelectorAll("video")).some(
    (v) => !v.paused && !v.ended,
  );

/**
 * /hraf/[slug] — one craft: videos · the craft · its startups · their pieces (with 3D and ordering).
 * `craft` comes from lib/crafts (already normalised). A section with nothing in it is left out, bands included.
 */
export function CraftScreen({ craft }) {
  return (
    <LayoutProvider>
      <CraftContent craft={craft} />
    </LayoutProvider>
  );
}

function CraftContent({ craft }) {
  const arrival = useArrival();
  const { t, lang, setLang } = useLanguage();
  const r = t.craft;
  const { layout } = useLayout();
  const router = useRouter();
  const { copy } = craft;
  const tag = pick(copy.tag, lang);
  const { round, status } = useRoundStatus();
  const key = lang === "en" ? "en" : "ar";
  // with no workshops: still waiting for the announced round's list, or how this round stands
  const announced = round?.roundYear || craft.year;
  const phase = announced > craft.year ? "soon" : (status?.phase ?? "soon");
  const workshopsTitle = ROUND_TEXT[key].workshops(
    pick(craft.label, lang),
    yearText(craft.year, lang),
    craft.startups.length,
  );
  // headings follow how many workshops are really shown under them
  const withPieces = new Set(craft.products.map((p) => p.startup)).size;
  const compared = craft.startups.filter((s) => s.compare).length;

  useWakeLock();
  useWarmMedia(craft.videos.map((v) => v.src)); // big screens keep the clips on the device after the first play
  useIdleReset(
    useCallback(() => {
      setLang("ar");
      router.push("/");
    }, [router, setLang]),
    IDLE_MS,
    isVideoPlaying,
  );

  // the corners are in the page, not on the screen: they sit at the very top and the very bottom and scroll with it
  const frame = useMemo(() => {
    if (!layout) return null;
    return computeFrame(layout.vw, layout.vh, {
      scale: layout.portrait ? FRAME_SCALE.portrait : FRAME_SCALE.landscape,
    });
  }, [layout]);

  const sections = [
    craft.videos.length > 0 && (
      <VideoShowcase
        key="videos"
        videos={craft.videos}
        label={pick(copy.videosAria, lang)}
      />
    ),
    guideTabs(craft.guide).length > 0 && (
      <CraftGuide
        key="guide"
        guide={craft.guide}
        title={pick(copy.guideTitle, lang)}
        sub={pick(copy.guideSub, lang)}
        kindsTitle={pick(copy.kindsTitle, lang)}
      />
    ),
    craft.startups.length > 0 ? (
      <StartupsSection
        key="startups"
        startups={craft.startups}
        videos={craft.videos}
        title={workshopsTitle}
        compareTitle={ROUND_TEXT[key].compare(compared)}
      />
    ) : (
      <section key="startups" className="rg-sec">
        <SectionHead
          id="rg-startups-h"
          eyebrow={r.eyebrowStartups}
          title={workshopsTitle}
          sub={ROUND_TEXT[key].none[phase](
            yearText(Math.max(announced, craft.year), lang),
          )}
        />
      </section>
    ),
    craft.products.length > 0 && (
      <ProductsSection
        key="products"
        products={craft.products}
        startups={craft.startups}
        title={ROUND_TEXT[key].pieces(withPieces)}
        sub={pick(copy.productsSub, lang)}
      />
    ),
  ].filter(Boolean);

  return (
    <main
      ref={arrival}
      className="rg"
      style={
        frame
          ? cssVars({
              "--fw": `${frame.corner.w}px`,
              "--fh": `${frame.corner.h}px`,
            })
          : undefined
      }
    >
      <div className="rg-wrap">
        {frame && (
          <>
            {["tl", "tr", "bl", "br"].map((pos) => (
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
          </>
        )}

        <div className="rg-page">
          <header className="rg-head">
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
            <SiteNav current="crafts" sub={pick(craft.title, lang)} />
            {/* dir=ltr pins each lotus to its own side in both languages; the title keeps the page direction */}
            <div className="rg-titlebar" dir="ltr">
              <Lotus side="l" />
              <h1 className="rg-title" dir={dirOf(lang)}>
                {pick(craft.title, lang)}
              </h1>
              <Lotus side="r" />
            </div>
            {tag && <p className="rg-tag">{tag}</p>}
          </header>

          {sections.map((section, i) => (
            <Fragment key={section.key}>
              {i > 0 && <Band />}
              {section}
            </Fragment>
          ))}

          <footer className="rg-end">
            {/* the same lotus that flanks the title, standing upright above the closing line */}
            <img
              className="rg-orn-lotus rg-end__lotus"
              src={CROWN.src}
              width={CROWN.w}
              height={CROWN.h}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            <p className="rg-end__lead">{r.moreCraftsLead}</p>
            <Link href="/hraf" className="rg-btn" prefetch>
              {r.moreCrafts}
              <svg
                className="rg-btn__arrow"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </footer>
        </div>
        <ScrollHint />
      </div>
    </main>
  );
}

/** The signature of the page: a woven kilim band between sections (pure CSS, see .rg-band). */
function Band() {
  return <div className="rg-band" aria-hidden="true" />;
}

/** Small lotus beside the title (the same crown the craft cards wear, turned outwards). */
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
