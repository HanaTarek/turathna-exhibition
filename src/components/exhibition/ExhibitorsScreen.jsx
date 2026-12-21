"use client";
import Link from "next/link";
import { StartupMark } from "@/components/craft/StartupsSection";
import { SITE } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { ExhibitionShell } from "./ExhibitionShell";

const year = (lang) => new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG", { useGrouping: false }).format(SITE.edition);

/** One compact name card per participant. */
export function ExhibitorsScreen({ exhibitors }) {
  const { t, lang } = useLanguage();
  return (
    <ExhibitionShell title={t.ex.title} tag={`${t.ex.tag} ${year(lang)}`} backHref="/" backLabel={t.back}>
      {exhibitors.length === 0 ? (
        <p className="ex-empty">{t.ex.empty}</p>
      ) : (
        <ul className="ex-list">
          {exhibitors.map((s) => (
            <li key={s.id}>
              <Link href={`/startups/${encodeURIComponent(s.id)}`} className="ex-tile">
                <StartupMark startup={s} lang={lang} />
                <span className="ex-tile__text">
                  <span className="ex-tile__name">{pick(s.name, lang)}</span>
                  <span className="ex-tile__craft">{pick(s.craftLabel, lang)}</span>
                </span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ExhibitionShell>
  );
}
