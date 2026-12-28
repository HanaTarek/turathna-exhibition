// PLACE AT: src/lib/crafts/index.js  (NEW FILE)
/**
 * The data layer for the crafts. Pages and the hub call ONLY these functions – never a data file directly –
 * so moving the content to Sanity is a change in `sources/`, not in any page or component.
 *
 *   getCraftSummaries()  → every craft, sorted, in the light shape the /hraf hub needs (published AND coming-soon)
 *   getCraft(slug)       → one PUBLISHED craft in full, or null (→ the route answers 404)
 *   getCraftSlugs()      → slugs of published crafts (for generateStaticParams)
 *   getProduct(id)       → ONE product of a published craft, with everything its preview shows, or null (→ 404)
 *
 * Server-side only: call them from server components / route files, never from a "use client" file.
 * Pick the source with CRAFTS_SOURCE=static (default) | sanity.
 */
import { cache } from "react";
import { SITE } from "@/config/site";
import { normalizeCraft, normalizeProduct, toSummary } from "./normalize";
import { sanitySource } from "./sources/sanity";
import { staticSource } from "./sources/static";

const source = process.env.CRAFTS_SOURCE === "sanity" ? sanitySource : staticSource;

const byOrder = (a, b) => a.order - b.order || a.slug.localeCompare(b.slug);

/** Every craft, normalised and sorted (summaries only carry what the hub shows). */
export const getCraftSummaries = cache(async () => {
  const raw = await source.list();
  return raw.map(normalizeCraft).filter(Boolean).sort(byOrder).map(toSummary);
});

/** The round on show. The built-in data has no rounds, so it shows everything. */
export const getRound = cache(async () => (await source.round?.()) ?? { year: SITE.edition, hidden: [] });

/** One published craft, or null when the slug is unknown, malformed or not published yet. */
export const getCraft = cache(async (slug) => {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const craft = normalizeCraft(await source.get(slug));
  if (!craft || craft.status !== "published" || craft.slug !== slug) return null;
  const round = await getRound();
  const hidden = new Set(round.hidden);
  return {
    ...craft,
    year: round.year,
    startups: craft.startups.filter((s) => !hidden.has(s.id)),
    products: craft.products.filter((p) => !hidden.has(p.id) && !hidden.has(p.startup)),
    videos: craft.videos.filter((v) => !hidden.has(v.id.replace(/-video$/, ""))),
  };
});

/** One product by id, or null (unknown, malformed, deleted, unpublished, or its craft is not published). */
export const getProduct = cache(async (id) => {
  // no dots: "drafts.x" and "versions.r.x" can never be asked for from the address bar
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  const product = normalizeProduct(await source.getProduct(id));
  return product && product.id === id ? product : null;
});

export async function getCraftSlugs() {
  const all = await getCraftSummaries();
  return all.filter((c) => !c.comingSoon).map((c) => c.slug);
}

/** Everyone taking part in this year's exhibition, each with their craft, products and workshop clip. */
export const getExhibitors = cache(async () => {
  const slugs = await getCraftSlugs();
  const crafts = (await Promise.all(slugs.map(getCraft))).filter(Boolean);
  return crafts.flatMap((c) =>
    c.startups
      .map((s) => ({
        ...s,
        craftLabel: c.label,
        year: c.year,
        clip: c.videos.find((v) => v.id === s.videoId) ?? null,
        products: c.products.filter((p) => p.startup === s.id),
      })),
  );
});

/** One participant by id, or null when unknown or not part of this round. */
export const getExhibitor = cache(async (id) => (await getExhibitors()).find((s) => s.id === id) ?? null);
