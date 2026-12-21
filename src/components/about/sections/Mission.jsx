"use client";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { Icon } from "../ui/Icon";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** Why the exhibition exists: numbered cards with an icon. */
export function Mission({ mission }) {
  const { lang } = useLanguage();
  if (!mission.items.length) return null;
  return (
    <section className="ab-sec">
      <SectionHead head={mission} />
      <ul className="ab-grid ab-grid--2">
        {mission.items.map((item, i) => (
          <Reveal as="li" key={`${item.title.en}-${i}`} delay={i * 90} className="ab-card ab-card--mission">
            <span className="ab-card__icon">
              <Icon name={item.icon} />
            </span>
            <span className="ab-card__no" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="ab-h3">{pick(item.title, lang)}</h3>
            {item.text && <p className="ab-text">{pick(item.text, lang)}</p>}
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
