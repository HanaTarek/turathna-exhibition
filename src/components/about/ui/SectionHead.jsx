"use client";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { Reveal } from "./Reveal";

/** Small gold label · big title · one line of introduction. Draws nothing without a title. */
export function SectionHead({ head, tone }) {
  const { lang } = useLanguage();
  if (!head?.title) return null;
  return (
    <Reveal as="header" className={`ab-head${tone === "dark" ? " ab-head--dark" : ""}`}>
      {head.eyebrow && <p className="ab-eyebrow">{pick(head.eyebrow, lang)}</p>}
      <h2 className="ab-h2">{pick(head.title, lang)}</h2>
      {head.lead && <p className="ab-sub">{pick(head.lead, lang)}</p>}
    </Reveal>
  );
}
