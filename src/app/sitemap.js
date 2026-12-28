import { getCraft, getCraftSlugs, getExhibitors } from "@/lib/crafts";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";
export const revalidate = false; // static: rebuilt on each deploy

/** Built from the published content, so what the client adds in Sanity appears here by itself. */
export default async function sitemap() {
  const slugs = await getCraftSlugs();
  const crafts = (await Promise.all(slugs.map(getCraft))).filter(Boolean);
  const exhibitors = await getExhibitors();
  const paths = [
    "/",
    "/hraf",
    "/startups",
    ...crafts.map((c) => `/hraf/${c.slug}`),
    ...exhibitors.map((s) => `/startups/${s.id}`),
    ...crafts.flatMap((c) => c.products.map((p) => `/products/${p.id}`)),
  ];
  return [...new Set(paths)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
