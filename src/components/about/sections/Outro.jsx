"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CROWN } from "@/config/crafts";
import { SITE } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { Reveal } from "../ui/Reveal";

/** The end of the page: back to the hall, or straight into the crafts. */
export function Outro({ source, onBack }) {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const journey = SITE.routes.journey;
  // the crafts screen is the likely next step: have it ready before the button is touched
  useEffect(() => {
    if (journey) router.prefetch(journey);
  }, [journey, router]);
  return (
    <footer className="ab-sec ab-outro">
      <Reveal className="ab-outro__inner">
        <img className="ab-outro__lotus" src={CROWN.src} width={CROWN.w} height={CROWN.h} alt="" aria-hidden="true" draggable={false} />
        <div className="ab-actions">
          {journey && (
            <button
              type="button"
              className="ab-btn"
              onClick={() => {
                buzz(15);
                router.push(journey);
              }}
            >
              {t.aboutJourney}
            </button>
          )}
          <button type="button" className="ab-btn ab-btn--ghost" onClick={onBack}>
            {t.aboutBack}
          </button>
        </div>
        {source && <p className="ab-source">{pick(source, lang)}</p>}
      </Reveal>
    </footer>
  );
}
