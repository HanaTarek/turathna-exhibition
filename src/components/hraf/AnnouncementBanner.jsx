"use client";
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
 * The photo goes straight from Sanity's own image CDN, already resized and in AVIF/WebP (`auto=format`), and the browser
 * picks the width it needs (`srcSet`). It used to go through next/image: that made OUR server download the original, convert
 * it and cache it on the first request, so the first visit after publishing waited for that work. Sanity's CDN does the
 * same resizing, but it is already warm and global. Local images (static source) are used as they are.
 */
const SANITY_CDN = "https://cdn.sanity.io/";
const PHOTO_WIDTHS = [640, 1024, 1600]; // only a faint background behind the text: no need for more
function photoSources(url) {
  if (!url.startsWith(SANITY_CDN)) return { src: url };
  const sep = url.includes("?") ? "&" : "?";
  const at = (w) => `${url}${sep}w=${w}&auto=format&q=60&fit=max`;
  return {
    src: at(1600),
    srcSet: PHOTO_WIDTHS.map((w) => `${at(w)} ${w}w`).join(", "),
  };
}

/**
 * The announcement ribbon: a slim strip, edge to edge, at the very top of the page ABOVE the frame. One line with the
 * optional gold label, the headline and the details; the photo is only a faint, dark background behind them.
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
  const photo = a.image ? photoSources(a.image) : null;

  return (
    <section className="ann" aria-labelledby={title ? labelId : undefined}>
      {photo && (
        <img
          className="ann__img"
          {...photo}
          sizes="100vw"
          alt="" /* decorative: everything it says is written in the text, in both languages */
          width={1600}
          height={200}
          loading="eager"
          fetchPriority="high"
          decoding="async"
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
