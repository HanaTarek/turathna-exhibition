"use client";
import Link from "next/link";
import { StartupMark } from "@/components/craft/StartupsSection";
import { days, useRoundStatus } from "@/components/ui/RoundStatus";
import { ROUND_TEXT, yearText } from "@/i18n/rounds";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { ExhibitionShell } from "./ExhibitionShell";

/** One compact name card per participant. */
export function ExhibitorsScreen({ exhibitors, round }) {
  const { t, lang } = useLanguage();
  const { round: dates, status } = useRoundStatus();
  const key = lang === "en" ? "en" : "ar";
  const text = ROUND_TEXT[key];
  const announced = Number(dates?.startDate?.slice(0, 4)) || round;
  const left = status?.phase === "soon" ? days(status.days, key) : null;
  let line = null;
  if (round < announced) line = text.waiting(yearText(announced, key), left);
  else if (status?.phase === "past") line = text.past(yearText(status.year, key), yearText(status.next, key));
  else if (status) line = left ? text.soon(left) : text.live;
  // only the round in the heading; a craft page may still show its own earlier workshops
  const shown = exhibitors.filter((s) => s.year === round);
  return (
    <ExhibitionShell title={text.makers(yearText(round, key))} tag={line}>
      {shown.length === 0 ? (
        <p className="ex-empty">{t.ex.empty}</p>
      ) : (
        <ul className="ex-list">
          {shown.map((s) => (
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
