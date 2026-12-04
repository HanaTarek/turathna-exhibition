// PLACE AT: src/components/rugs/RugsScreen.jsx  (NEW FILE)
"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { GoldDust } from "@/components/layout/GoldDust";
import { LangToggle } from "@/components/ui/LangToggle";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { dirOf } from "@/i18n/translations";
import { useIdleReset } from "@/hooks/useIdleReset";
import { useWakeLock } from "@/hooks/useWakeLock";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";
import { CraftGuide } from "./CraftGuide";
import { ProductsSection } from "./ProductsSection";
import { StartupsSection } from "./StartupsSection";
import { VideoShowcase } from "./VideoShowcase";

/** Same slim ornamental corners as the crafts hub. */
const FRAME_SCALE = { landscape: 0.5, portrait: 0.46 };
/** Below this width the page is a phone: no particle canvas. */
const PHONE_MAX_WIDTH = 640;
/** This page is long and has videos to watch: give the visitor longer than the hall before sending the screen back. */
const IDLE_MS = 90_000;
/** True while any clip on the page is playing: nobody is "away" while watching. */
const isVideoPlaying = () => Array.from(document.querySelectorAll("video")).some((v) => !v.paused && !v.ended);

/** /hraf/rugs — rug-making: videos · the craft · two startups · their pieces (with 3D and ordering). */
export function RugsScreen() {
  return (
    <LayoutProvider>
      <RugsContent />
    </LayoutProvider>
  );
}

function RugsContent() {
  const { t, lang, setLang } = useLanguage();
  const r = t.rugs;
  const { layout } = useLayout();
  const router = useRouter();

  useWakeLock();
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
    return computeFrame(layout.vw, layout.vh, { scale: layout.portrait ? FRAME_SCALE.portrait : FRAME_SCALE.landscape });
  }, [layout]);

  return (
    <main className="rg" style={frame ? cssVars({ "--fw": `${frame.corner.w}px`, "--fh": `${frame.corner.h}px` }) : undefined}>
      {layout && layout.vw > PHONE_MAX_WIDTH && <GoldDust />}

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
              />
            ))}
          </>
        )}

        <div className="rg-page">
          <header className="rg-head">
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
            <nav className="rg-bar" aria-label={t.mainNavAria}>
              <Link href="/hraf" className="lang-toggle" prefetch>
                {r.backToCrafts}
              </Link>
              <LangToggle />
            </nav>
            {/* dir=ltr pins each lotus to its own side in both languages; the title keeps the page direction */}
            <div className="rg-titlebar" dir="ltr">
              <Lotus side="l" />
              <h1 className="rg-title" dir={dirOf(lang)}>
                {r.title}
              </h1>
              <Lotus side="r" />
            </div>
            <p className="rg-tag">{r.tag}</p>
          </header>

          <VideoShowcase />
          <Band />
          <CraftGuide />
          <Band />
          <StartupsSection />
          <Band />
          <ProductsSection />

          <footer className="rg-end">
            <Link href="/hraf" className="rg-btn" prefetch>
              {r.moreCrafts}
            </Link>
          </footer>
        </div>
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
