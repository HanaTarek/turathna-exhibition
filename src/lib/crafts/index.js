// PLACE AT: src/lib/crafts/index.js  (NEW FILE)
/**
 * The data layer for the crafts. Pages and the hub call ONLY these functions – never a data file directly –
 * so moving the content to Sanity is a change in `sources/`, not in any page or component.
 *
 *   getCraftSummaries()  → every craft, sorted, in the light shape the /hraf hub needs (published AND coming-soon)
 *   getCraft(slug)       → one PUBLISHED craft in full, or null (→ the route answers 404)
 *   getCraftSlugs()      → slugs of published crafts (for generateStaticParams)
 *
 * Server-side only: call them from server components / route files, never from a "use client" file.
 * Pick the source with CRAFTS_SOURCE=static (default) | sanity.
 */
import { cache } from "react";
import { normalizeCraft, toSummary } from "./normalize";
import { sanitySource } from "./sources/sanity";
import { staticSource } from "./sources/static";

const source = process.env.CRAFTS_SOURCE === "sanity" ? sanitySource : staticSource;

const byOrder = (a, b) => a.order - b.order || a.slug.localeCompare(b.slug);

/** Every craft, normalised and sorted (summaries only carry what the hub shows). */
export const getCraftSummaries = cache(async () => {
  const raw = await source.list();
  return raw.map(normalizeCraft).filter(Boolean).sort(byOrder).map(toSummary);
});

/** One published craft, or null when the slug is unknown, malformed or not published yet. */
export const getCraft = cache(async (slug) => {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const craft = normalizeCraft(await source.get(slug));
  return craft && craft.status === "published" && craft.slug === slug ? craft : null;
});

export async function getCraftSlugs() {
  const all = await getCraftSummaries();
  return all.filter((c) => !c.comingSoon).map((c) => c.slug);
}
