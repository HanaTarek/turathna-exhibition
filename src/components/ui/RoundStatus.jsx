"use client";
import { useEffect, useState } from "react";
import { useRound } from "@/context/RoundContext";
import { yearText } from "@/i18n/rounds";
import { useLanguage } from "@/context/LanguageContext";
import { roundStatus } from "@/lib/roundStatus";

const TEXT = {
  ar: {
    past: (y, n) => `اختُتمت دورة ${y} · ترقبوا قريبًا الإعلان عن دورة ${n}`,
    live: (y) => `دورة ${y} منعقدة الآن`,
    soon: (y) => `دورة ${y} · متبقي`,
    units: { one: "يوم واحد", two: "يومان", few: "أيام", many: "يومًا", other: "يوم" },
  },
  en: {
    past: (y, n) => `The ${y} round has ended · The ${n} round will be announced soon`,
    live: (y) => `The ${y} round is open now`,
    soon: (y) => `${y} round opens in`,
    units: { one: "day", other: "days" },
  },
};

export function days(n, lang) {
  const form = new Intl.PluralRules(lang).select(n);
  if (lang === "ar" && (form === "one" || form === "two")) return TEXT.ar.units[form];
  const number = new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en").format(n);
  return `${number} ${TEXT[lang].units[form] ?? TEXT[lang].units.other}`;
}

/** The round's dates and today's phase. Worked out in the browser, so a cached page or an always-on kiosk stays right. */
export function useRoundStatus() {
  const round = useRound();
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);
  return { round, status: now && roundStatus(round?.startDate, round?.endDate, now, round?.roundYear) };
}

export function RoundStatus() {
  const { lang } = useLanguage();
  const { status } = useRoundStatus();
  if (!status) return null;
  const key = lang === "en" ? "en" : "ar";
  const label = TEXT[key][status.phase](yearText(status.year, key), status.next && yearText(status.next, key));
  return <span className="round-status">{status.phase === "soon" ? `${label} ${days(status.days, key)}` : label}</span>;
}
