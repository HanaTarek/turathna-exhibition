"use client";
import Image from "next/image";
import { useId, useEffect, useLayoutEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cssVars } from "@/lib/cssVars";
import { pick } from "@/lib/pick";

/** The loading screen reads this (localStorage) to know whether to reserve room for a banner, so the cards never jump. */
export const BANNER_HINT_KEY = "turathna:hraf-banner";
/** The kiosk never reloads, so it re-checks the dates by itself, this often. */
const RECHECK_MS = 60_000;

/** The first candidate whose dates are valid at `now` (candidates arrive newest first). `now = null` → just the first. */
function pickActive(items, now) {
  if (now === null) return items[0] ?? null;
  return (
    items.find(
      (a) =>
        (!a.startsAt || Date.parse(a.startsAt) <= now) && (!a.endsAt || Date.parse(a.endsAt) > now),
    ) ?? null
  );
}

/**
 * The announcement band between the header and the cards: a photo with a headline, the details and an optional gold label.
 * `items` = candidates from getAnnouncements() (server). The page may be a cached copy, so the dates are judged here, in the
 * browser, before the first paint: a banner that has ended disappears, one that has started appears, with no reload.
 * Nothing to show → renders nothing at all (the page looks exactly as it did before banners existed).
 */
export function AnnouncementBanner({ items }) {
  const { lang } = useLanguage();
  const labelId = useId();
  // first render = the server's choice (so hydration matches); the layout effect corrects it before anything is painted
  const [now, setNow] = useState(null);
  useLayoutEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), RECHECK_MS);
    return () => clearInterval(timer);
  }, []);
  const a = pickActive(items ?? [], now);

  // remember whether there is a banner, for the loading screen of the next visit
  const shown = Boolean(a);
  useEffect(() => {
    try {
      localStorage.setItem(BANNER_HINT_KEY, shown ? "1" : "0");
    } catch {
      /* private mode / storage full: the loading screen just won't reserve the room */
    }
  }, [shown]);

  if (!a) return null;
  const title = pick(a.title, lang);
  const details = pick(a.details, lang);
  const badge = pick(a.badge, lang);

  return (
    <section className="ann" aria-labelledby={title ? labelId : undefined}>
      {a.image && (
        <Image
          className="ann__img"
          src={a.image}
          alt="" /* decorative: everything it says is written in the text, in both languages */
          fill
          sizes="(max-width: 640px) 96vw, 80vw"
          quality={75}
          priority
          draggable={false}
          style={a.focus ? { objectPosition: `${a.focus.x * 100}% ${a.focus.y * 100}%` } : undefined}
        />
      )}
      <div className="ann__body">
        {badge && <span className="ann__badge">{badge}</span>}
        {title && (
          <h2 className="ann__title" id={labelId}>
            {title}
          </h2>
        )}
        {details && <p className="ann__details">{details}</p>}
      </div>
    </section>
  );
}

/** Placeholder with the banner's exact size, for the loading screen (see HrafLoading.jsx). */
export function AnnouncementSkeleton() {
  return (
    <div className="ann ann--sk" aria-hidden="true" style={cssVars({ "--i": 0 })}>
      <span className="hl-line ann__sk-badge" />
      <span className="hl-line ann__sk-title" />
      <span className="hl-line ann__sk-details" />
    </div>
  );
}
