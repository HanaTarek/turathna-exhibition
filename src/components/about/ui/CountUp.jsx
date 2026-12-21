"use client";
import { useLanguage } from "@/context/LanguageContext";
import { useCountUp } from "@/hooks/useCountUp";

const FORMAT = { ar: new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }), en: new Intl.NumberFormat("en", { maximumFractionDigits: 0 }) };

/** `+1,000` / `٧٠٪`: counts up while `active`. The sign and the number keep their order in both directions (dir="ltr"). */
export function CountUp({ value, prefix = "", suffix = "", active }) {
  const { lang } = useLanguage();
  const n = useCountUp(value, active);
  const unit = suffix.replace("%", lang === "ar" ? "٪" : "%");
  return (
    <span dir="ltr" className="ab-count">
      {prefix}
      {FORMAT[lang === "en" ? "en" : "ar"].format(Math.round(n))}
      {unit}
    </span>
  );
}
