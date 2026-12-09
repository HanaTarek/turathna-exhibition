/**
 * The announcement banner on /hraf (an exhibition date, a discount …). Server-side only, like lib/crafts.
 *
 *   getAnnouncements() → up to 5 candidates, newest first, in the plain shape <AnnouncementBanner/> needs; [] = no banner.
 *
 * It returns candidates and NOT "the one to show": the page is cached for an hour, so a banner may start or end while
 * that copy is still being served. The browser picks the one whose dates are valid RIGHT NOW (see AnnouncementBanner).
 *
 * It never throws: a problem with the announcement must not take the crafts screen down with it.
 */
import { cache } from "react";
import { STATIC_ANNOUNCEMENTS } from "@/data/announcements";
import { loc } from "./crafts/normalize";
import { query } from "./crafts/sources/sanity";

const useSanity = process.env.CRAFTS_SOURCE === "sanity";
const ANNOUNCEMENTS_CACHE = { revalidate: 60, tags: ["announcements"] };

/** Active, not already over. A draft never reaches the kiosk (with a read token the API would also return drafts). */
const GROQ = `*[_type == "announcement" && active != false && !(_id in path("drafts.**")) && (!defined(endsAt) || endsAt > now())]
  | order(startsAt desc, _createdAt desc)[0...5]{
  "id": _id, badge, title, details, startsAt, endsAt,
  "image": image.asset->url,
  "hotspot": image.hotspot
}`;

const text = (v) => {
  const l = loc(v);
  return l.ar || l.en ? l : null;
};
/** A valid ISO date string or null. */
const when = (v) => {
  const t = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

/** One raw announcement → the plain shape, or null when there is nothing worth showing. */
export function normalizeAnnouncement(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = text(raw.title);
  const details = text(raw.details);
  if (!title && !details) return null;
  const h = raw.hotspot;
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : "announcement",
    badge: text(raw.badge),
    title,
    details,
    image: typeof raw.image === "string" && raw.image ? raw.image : null,
    // Sanity's hotspot is the editor's "keep this visible" point → used as the photo's focal point
    focus: Number.isFinite(h?.x) && Number.isFinite(h?.y) ? { x: h.x, y: h.y } : null,
    startsAt: when(raw.startsAt),
    endsAt: when(raw.endsAt),
  };
}

export const getAnnouncements = cache(async () => {
  try {
    // own cache entry, re-read every minute (the crafts use 5 min): a new banner, or an unticked "Show it", must not wait
    // 5 minutes. The "announcements" tag lets the Sanity webhook refresh it at once (see api/revalidate/route.js).
    const raw = useSanity ? await query(GROQ, {}, ANNOUNCEMENTS_CACHE) : STATIC_ANNOUNCEMENTS;
    const now = Date.now();
    return (Array.isArray(raw) ? raw : [])
      .map(normalizeAnnouncement)
      .filter((a) => a && (!a.endsAt || Date.parse(a.endsAt) > now))
      .slice(0, 5);
  } catch (err) {
    console.error("[announcements] could not load, showing no banner:", err?.message ?? err);
    return [];
  }
});
