"use client";
import { useInfoCard } from "@/context/InfoCardContext";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useAboutScroll } from "@/hooks/useAboutScroll";
import { cx } from "@/lib/cx";
import { Crafts } from "./sections/Crafts";
import { Guests } from "./sections/Guests";
import { Intro } from "./sections/Intro";
import { Mission } from "./sections/Mission";
import { Outro } from "./sections/Outro";
import { Participation } from "./sections/Participation";
import { Services } from "./sections/Services";
import { Stats } from "./sections/Stats";
import { Visit } from "./sections/Visit";
import { ScrollCue } from "./ScrollCue";
import { CROWN } from "@/config/crafts";
import { ScrollHint } from "@/components/ui/ScrollHint";

/**
 * “About the exhibition”, under the hall.
 *
 * As soon as the home screen opens a cue appears at the bottom, over a big lotus; touching it (or swiping / scrolling up, or pressing ↓)
 * slides the sections up over the hall. The hall stays where it is underneath, so nothing in it has to know about this layer.
 * Draws nothing when there is no content (no arrow either), and unmounts when the kiosk goes back to the splash, so the
 * next visitor starts from the hall again.
 *
 * @param {{ content: object | null }} props  `content` comes from getAbout() (lib/about.js)
 */
export function AboutLayer({ content }) {
  const { phase } = useKiosk();
  if (!content || phase !== "home") return null;
  return <AboutSheet content={content} />;
}

function AboutSheet({ content }) {
  const { t } = useLanguage();
  const { markActivity } = useKiosk();
  const { hide: hideInfo } = useInfoCard();
  const { scroller, sheet, reading, openAbout, backToHall } = useAboutScroll({ onActivity: markActivity, onOpen: hideInfo });
  return (
    <>
      {/* The scroller covers the screen but lets touches through to the hall; only the sheet itself takes them. */}
      <div ref={scroller} className="about" aria-label={t.aboutAria}>
        <div className="about__veil" aria-hidden="true" />
        {/* the hall's screen: the cue sits at its bottom, exactly in the row the dock keeps free, and scrolls away with it */}
        <div className="about__gap">
          <ScrollCue onClick={openAbout} />
        </div>
        <div ref={sheet} className="about__sheet" role="region" aria-label={t.aboutAria}>
          {/* centred on the seam: its upper half blooms behind the cue in the hall, its lower half rests on the sheet */}
          <img className="about__lotus" src={CROWN.src} width={CROWN.w} height={CROWN.h} alt="" aria-hidden="true" draggable={false} />
          <button type="button" className={cx("about__up", reading && "is-on")} tabIndex={reading ? 0 : -1} onClick={backToHall}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 15l6-6 6 6" />
            </svg>
            {t.aboutBack}
          </button>
          <div className="ab-wrap">
            <Intro about={content} />
            <Stats stats={content.stats} />
            <Mission mission={content.mission} />
            <Participation participation={content.participation} />
            <Guests guests={content.guests} />
            <Services services={content.services} />
            <Crafts crafts={content.crafts} />
            <Visit visit={content.visit} />
            <Outro source={content.source} onBack={backToHall} />
          </div>
        </div>
        <ScrollHint after={0.98} />
      </div>
    </>
  );
}
