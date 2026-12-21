"use client";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** The guest pavilions. A card with a highlight (e.g. "Guest of honour") stands out. */
export function Guests({ guests }) {
  const { lang } = useLanguage();
  if (!guests.items.length) return null;
  return (
    <section className="ab-sec">
      <SectionHead head={guests} />
      <ul className="ab-grid ab-grid--guests">
        {guests.items.map((g, i) => (
          <Reveal as="li" key={`${g.name.en}-${i}`} delay={i * 90} className={cx("ab-card ab-guest", g.badge && "ab-guest--hl")}>
            {g.flag && <img className="ab-guest__flag" src={g.flag} alt="" loading="lazy" decoding="async" draggable={false} />}
            {g.badge && <span className="ab-chip ab-chip--gold">{pick(g.badge, lang)}</span>}
            <h3 className="ab-h3">{pick(g.name, lang)}</h3>
            {g.note && <p className="ab-text">{pick(g.note, lang)}</p>}
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
