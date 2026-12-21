"use client";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { Icon } from "../ui/Icon";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** What the development center does for a business owner, step by step. */
export function Services({ services }) {
  const { lang } = useLanguage();
  if (!services.items.length) return null;
  return (
    <section className="ab-sec">
      <SectionHead head={services} />
      <ol className="ab-grid ab-grid--3">
        {services.items.map((s, i) => (
          <Reveal as="li" key={`${s.title.en}-${i}`} delay={(i % 3) * 90} className="ab-card ab-service">
            <span className="ab-card__icon">
              <Icon name={s.icon} />
            </span>
            <span className="ab-card__no" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="ab-h3">{pick(s.title, lang)}</h3>
            {s.text && <p className="ab-text">{pick(s.text, lang)}</p>}
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
