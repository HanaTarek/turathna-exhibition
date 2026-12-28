/**
 * The “About the exhibition” content under the hall. Server-side only, like lib/crafts and lib/announcements.
 *
 *   getAbout() → the plain shape <AboutLayer/> draws, or null when there is nothing to show (no arrow, no sections).
 *
 * Source: the Studio’s single “About the exhibition” document when CRAFTS_SOURCE=sanity (and one is published), else
 * data/about.js. It never throws: a problem here must not take the hall down.
 */
import { cache } from "react";
import { roundYearOf } from "@/lib/roundStatus";
import { STATIC_ABOUT } from "@/data/about";
import { loc } from "./crafts/normalize";
import { query } from "./crafts/sources/sanity";

const useSanity = process.env.CRAFTS_SOURCE === "sanity";
// cached until the next deploy (a Sanity publish starts one)
const ABOUT_CACHE = { revalidate: false, tags: ["about"] };

// Small, auto-format versions: these images are plain <img> tags.
const img = (field, w) => `${field}.asset->url + "?w=${w}&auto=format"`;

/** The Studio document is flat (easy to edit); this reshapes it into the same nested shape data/about.js uses. */
const GROQ = `*[_type == "aboutExhibition" && !(_id in path("drafts.**"))][0]{
  edition, title, slogan, lead, dates, roundYear, startDate, endDate, venue, "heroImage": ${img("heroImage", 1800)},
  "stats": stats[]{ value, prefix, suffix, label },
  "mission": { "eyebrow": missionEyebrow, "title": missionTitle, "lead": missionLead, "items": missionItems[]{ icon, title, text } },
  "participation": { "eyebrow": participationEyebrow, "title": participationTitle, "lead": participationLead,
    "shares": participationShares[]{ percent, label, detail }, "rings": participationRings[]{ percent, label } },
  "guests": { "eyebrow": guestsEyebrow, "title": guestsTitle, "lead": guestsLead,
    "items": guests[]{ badge, name, note, "flag": ${img("flag", 200)} } },
  "services": { "eyebrow": servicesEyebrow, "title": servicesTitle, "lead": servicesLead, "items": services[]{ icon, title, text } },
  "crafts": { "eyebrow": craftsEyebrow, "title": craftsTitle, "lead": craftsLead, "tags": craftTags,
    "gallery": gallery[]{ "image": ${img("@", 1400)}, "focus": hotspot, caption } },
  "visit": { "eyebrow": visitEyebrow, "title": visitTitle, "lead": visitLead, "rows": visitRows[]{ label, value }, qrUrl, qrCaption },
  source
}`;

/* ---- tiny, forgiving readers: a bad field is dropped, never thrown ---- */
const text = (v) => {
  const l = loc(v);
  return l.ar || l.en ? l : null;
};
const list = (v) => (Array.isArray(v) ? v : []);
const url = (v) => (typeof v === "string" && /^(https?:\/\/|\/)/.test(v) ? v : null);
/** A web address only (the QR code must never point at a local path). */
const web = (v) => (typeof v === "string" && /^https?:\/\//.test(v) ? v : null);
const num = (v) => (Number.isFinite(v) ? v : null);
const percent = (v) => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : null);
/** `{ ar: [..], en: [..] }` → a list for the current language is picked in the component; empty side falls back to the other. */
const tags = (v) => {
  const clean = (a) => list(a).filter((s) => typeof s === "string" && s.trim());
  const ar = clean(v?.ar);
  const en = clean(v?.en);
  return ar.length || en.length ? { ar: ar.length ? ar : en, en: en.length ? en : ar } : null;
};
const head = (s) => ({ eyebrow: text(s?.eyebrow), title: text(s?.title), lead: text(s?.lead) });
/** Keeps the items that survive `read`; `null` from `read` drops one. */
const items = (v, read) => list(v).map(read).filter(Boolean);

/** "17 – 24 October 2026" in both languages, from the two date fields. */
function range(start, end) {
  const a = new Date(start);
  const b = new Date(end);
  if (!start || !end || !(a <= b)) return null;
  const write = (locale) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatRange(a, b);
  return { ar: write("ar-EG"), en: write("en-GB") };
}

/** The edition label, always carrying the round's year. */
function editionOf(label, year) {
  if (!year) return label;
  const arabic = new Intl.NumberFormat("ar-EG", { useGrouping: false }).format(year);
  if (!label) return { ar: `دورة ${arabic}`, en: `${year} edition` };
  // a year typed into the label ("الدورة الثامنة · ٢٠٢٦") follows the round year too
  const swap = (s) => s?.replace(/20\d\d|٢٠[٠-٩]{2}/g, (typed) => (typed.startsWith("20") ? String(year) : arabic));
  return { ar: swap(label.ar), en: swap(label.en) };
}

export function normalizeAbout(raw) {
  if (!raw || typeof raw !== "object") return null;
  const roundYear = roundYearOf(raw.roundYear, raw.startDate);
  const about = {
    edition: editionOf(text(raw.edition), roundYear),
    title: text(raw.title),
    slogan: text(raw.slogan),
    lead: text(raw.lead),
    dates: range(raw.startDate, raw.endDate) ?? text(raw.dates),
    venue: text(raw.venue),
    roundYear,
    startDate: raw.startDate ?? null,
    endDate: raw.endDate ?? null,
    heroImage: url(raw.heroImage),
    source: text(raw.source),
    stats: items(raw.stats, (s) => {
      const label = text(s?.label);
      return label && num(s?.value) !== null
        ? { value: s.value, prefix: typeof s.prefix === "string" ? s.prefix : "", suffix: typeof s.suffix === "string" ? s.suffix : "", label }
        : null;
    }),
    mission: {
      ...head(raw.mission),
      items: items(raw.mission?.items, (i) => (text(i?.title) ? { icon: i.icon ?? null, title: text(i.title), text: text(i.text) } : null)),
    },
    participation: {
      ...head(raw.participation),
      shares: items(raw.participation?.shares, (i) =>
        text(i?.label) && percent(i?.percent) !== null ? { percent: percent(i.percent), label: text(i.label), detail: text(i.detail) } : null,
      ),
      rings: items(raw.participation?.rings, (i) => (text(i?.label) && percent(i?.percent) !== null ? { percent: percent(i.percent), label: text(i.label) } : null)),
    },
    guests: {
      ...head(raw.guests),
      items: items(raw.guests?.items, (i) => (text(i?.name) ? { badge: text(i.badge), name: text(i.name), note: text(i.note), flag: url(i.flag) } : null)),
    },
    services: {
      ...head(raw.services),
      items: items(raw.services?.items, (i) => (text(i?.title) ? { icon: i.icon ?? null, title: text(i.title), text: text(i.text) } : null)),
    },
    crafts: {
      ...head(raw.crafts),
      tags: tags(raw.crafts?.tags),
      gallery: items(raw.crafts?.gallery, (g) =>
        url(g?.image)
          ? { image: g.image, caption: text(g.caption), focus: Number.isFinite(g?.focus?.x) && Number.isFinite(g?.focus?.y) ? { x: g.focus.x, y: g.focus.y } : null }
          : null,
      ),
    },
    visit: {
      ...head(raw.visit),
      rows: items(raw.visit?.rows, (r) => (text(r?.label) && text(r?.value) ? { label: text(r.label), value: text(r.value) } : null)),
      qrUrl: web(raw.visit?.qrUrl),
      qrCaption: text(raw.visit?.qrCaption),
    },
  };
  // an About with no title and no sections would only add an arrow that leads nowhere
  const hasSection = about.stats.length || about.mission.items.length || about.participation.shares.length || about.participation.rings.length || about.guests.items.length || about.services.items.length || about.crafts.tags || about.crafts.gallery.length || about.visit.rows.length;
  return about.title && (about.lead || hasSection) ? about : null;
}

export const getAbout = cache(async () => {
  try {
    const raw = useSanity ? ((await query(GROQ, {}, ABOUT_CACHE)) ?? STATIC_ABOUT) : STATIC_ABOUT;
    return normalizeAbout(raw);
  } catch (err) {
    if (process.env.VINEXT_PRERENDER === "1") throw err; // never bake a failed fetch into the built pages
    console.error("[about] could not load, showing no About section:", err?.message ?? err);
    return null;
  }
});
