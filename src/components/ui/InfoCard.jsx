"use client";
import { useLayoutEffect, useRef } from "react";
import { useInfoCard } from "@/context/InfoCardContext";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
/** Floating card that explains the piece the visitor tapped. */
export function InfoCard() {
  const { info, hide } = useInfoCard();
  const { t } = useLanguage();
  const ref = useRef(null);
  // place the card above the tapped object (or below it when there's no room), kept inside the screen
  useLayoutEffect(() => {
    const el = ref.current;
    const a = info.anchor;
    if (!el || !a || !info.open) return;
    const { offsetWidth: w, offsetHeight: h } = el;
    const cx0 = a.x ?? a.left + a.width / 2;
    const left = Math.max(12, Math.min(window.innerWidth - w - 12, cx0 - w / 2));
    let top = a.top - h - 16;
    if (top < 12) top = Math.min(window.innerHeight - h - 12, a.bottom + 16);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [info.open, info.anchor, info.key, t]);
  return (
    <aside ref={ref} className={cx("info-card", info.open && "show")} role="dialog" aria-live="polite">
      <button type="button" className="info-card__close" aria-label={t.close} onClick={hide}>
        ×
      </button>
      <h3>{info.key ? t[`${info.key}T`] : ""}</h3>
      <i className="orn" />
      <p>{info.key ? t[`${info.key}D`] : ""}</p>
    </aside>
  );
}
