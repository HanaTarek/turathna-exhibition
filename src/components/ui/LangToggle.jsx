"use client";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
/** AR ⇄ EN switch (top corner). */
export function LangToggle({ className }) {
  const { t, otherLang, toggleLang } = useLanguage();
  return (
    <button
      type="button"
      className={cx("lang-toggle", className)}
      lang={otherLang}
      onClick={() => {
        buzz(12);
        toggleLang();
      }}
    >
      {t.langSwitch}
    </button>
  );
}
