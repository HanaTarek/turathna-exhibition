"use client";
import { useRoundStatus } from "@/components/ui/RoundStatus";
import { useLanguage } from "@/context/LanguageContext";

/** Says what this site is: the exhibition's name, then edition, dates and venue (from the About content, when there is one). */
export function ExhibitionHeading({ about, as: Name = "p" }) {
  const { t, lang } = useLanguage();
  const { round, status } = useRoundStatus();
  // with round dates, the details wait until we know the round has not ended
  const details = about && (!round?.startDate || (status && status.phase !== "past"));
  const pick = (v) => v?.[lang] || v?.ar || v?.en;
  return (
    <div className="expo">
      <Name className="expo__name">{t.expoName}</Name>
      {details && (
        <p className="expo__info">
          {[about.edition, about.dates, about.venue].map(pick).filter(Boolean).join(" | ")}
        </p>
      )}
    </div>
  );
}
