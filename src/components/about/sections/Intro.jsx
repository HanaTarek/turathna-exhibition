"use client";
import { CROWN } from "@/config/crafts";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { RoundStatus, useRoundStatus } from "@/components/ui/RoundStatus";
import { Icon } from "../ui/Icon";
import { Reveal } from "../ui/Reveal";

/** The opening: edition · title · slogan · introduction · when and where · an optional wide photo. */
export function Intro({ about }) {
  const { lang } = useLanguage();
  const { edition, title, slogan, lead, dates, venue, heroImage } = about;
  // once a round has ended its dates and place are old news
  const { round, status } = useRoundStatus();
  const showMeta =
    (dates || venue) &&
    (!round?.startDate || (status && status.phase !== "past"));
  // hidden after a round ends; back once the next round has its dates (coming soon or open)
  const showEdition =
    edition && (!round?.startDate || (status && status.phase !== "past"));
  return (
    <section className="ab-sec ab-intro">
      <Reveal className="ab-intro__text">
        {showEdition && <span className="ab-badge">{pick(edition, lang)}</span>}
        <RoundStatus about={about} />
        <h2 className="ab-h1">{pick(title, lang)}</h2>
        {slogan && (
          <p className="ab-slogan">
            <img
              className="ab-slogan__lotus"
              src={CROWN.src}
              width={CROWN.w}
              height={CROWN.h}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            <span>{pick(slogan, lang)}</span>
          </p>
        )}
        {lead && <p className="ab-lead">{pick(lead, lang)}</p>}
        {showMeta && (
          <ul className="ab-meta">
            {dates && (
              <li>
                <Icon name="calendar" />
                {pick(dates, lang)}
              </li>
            )}
            {venue && (
              <li>
                <Icon name="pin" />
                {pick(venue, lang)}
              </li>
            )}
          </ul>
        )}
      </Reveal>
      {heroImage && (
        <Reveal as="figure" delay={150} className="ab-hero">
          <img
            src={heroImage}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </Reveal>
      )}
    </section>
  );
}
