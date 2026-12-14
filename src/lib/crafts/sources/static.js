// PLACE AT: src/lib/crafts/sources/static.js  (NEW FILE)
/**
 * Source #1: plain JS files in src/data/crafts/. Every source has the same three methods:
 *   list()      → raw craft documents (may be "light": a title and a teaser is enough for the hub)
 *   get(slug)   → one raw, full craft document, or null
 *   getProduct(id) → one raw product with its `startup` and `craft` attached, or null
 * What they return is cleaned up by lib/crafts/normalize.js, so a source never has to be perfect.
 */
import { STATIC_CRAFTS } from "@/data/crafts";

export const staticSource = {
  async list() {
    return STATIC_CRAFTS;
  },
  async get(slug) {
    return STATIC_CRAFTS.find((c) => c.slug === slug) ?? null;
  },
  // product ids must be unique across the data files (the first match wins)
  async getProduct(id) {
    for (const craft of STATIC_CRAFTS) {
      if (craft.status !== "published") continue;
      const product = craft.products?.find((p) => p.id === id);
      if (product)
        return {
          ...product,
          startup: craft.startups?.find((s) => s.id === product.startup) ?? null,
          craft: { slug: craft.slug, label: craft.label, title: craft.title },
        };
    }
    return null;
  },
};
