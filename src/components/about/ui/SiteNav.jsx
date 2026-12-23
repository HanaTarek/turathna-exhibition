"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";

const ICONS = {
  home: "M3.5 11.2 12 4l8.5 7.2M6 10v9.5h4.4v-5.2h3.2v5.2H18V10",
  crafts: "M12 3l9 9-9 9-9-9zM12 8l4 4-4 4-4-4z",
  startups: "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 1.7 1.8 2.5 4 2.5S12 10.7 12 9c0 1.7 1.8 2.5 4 2.5S20 10.7 20 9M10 20v-5h4v5",
};

/**
 * Inner-page navigation: a quiet top line (where you are + language) and a floating glass dock with the three
 * main places. `current` = "crafts" | "startups"; `sub` = the name of the craft / maker when on a sub-page.
 */
export function SiteNav({ current, sub }) {
  const { t, otherLang, toggleLang } = useLanguage();
  const ref = useRef(null);
  const [host, setHost] = useState(null);
  useEffect(() => setHost(ref.current?.closest(".rg, .hraf") ?? null), []); // the dock lives in the page root (.rg, or .hraf on the crafts hub) so it shares its tokens
  const section = current === "crafts" ? { href: "/hraf", label: t.ex.navCrafts } : { href: "/startups", label: t.ex.navStartups };
  const items = [
    { id: "home", href: "/", label: t.back },
    { id: "crafts", href: "/hraf", label: t.ex.navCrafts },
    { id: "startups", href: "/startups", label: t.ex.navStartups },
  ];
  return (
    <>
      <nav className="rg-bar sn" aria-label={t.mainNavAria} ref={ref}>
        <p className="sn__trail">
          {sub ? (
            <>
              <Link href={section.href} prefetch>{section.label}</Link>
              <i aria-hidden="true" />
              <b aria-current="page">{sub}</b>
            </>
          ) : (
            <b aria-current="page">{section.label}</b>
          )}
        </p>
        <button
          type="button"
          className="sn__lang"
          lang={otherLang}
          onClick={() => {
            buzz(12);
            toggleLang();
          }}
        >
          {t.langSwitch}
        </button>
      </nav>
      {host &&
        createPortal(
          <nav className="sn-dock rg-scope" aria-label={t.mainNavAria}>
            {items.map((l) => (
              <Link key={l.id} href={l.href} prefetch className={cx("sn-dock__item", current === l.id && "is-on")} aria-current={current === l.id ? "page" : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={ICONS[l.id]} />
                </svg>
                <span>{l.label}</span>
              </Link>
            ))}
          </nav>,
          host,
        )}
    </>
  );
}
