/**
 * What "delete this craft / workshop" has to remove, and in which batches.
 * Pure functions (no React, no Sanity client) so they are easy to test.
 *
 * Relations in the data (both are required, strong references):
 *   product.startup → startup      startup.craft → craft
 * A reference always points at the PUBLISHED id, even from a draft. The same document can exist as
 * `id`, `drafts.id` and `versions.<release>.id`, and every one of them has to go.
 */
export type CascadeType = 'craft' | 'startup'
export type Plan = {
  /** every document id to delete, children first */
  ids: {products: string[]; startups: string[]; roots: string[]}
  /** how many distinct workshops / products (a draft and its published copy count once) */
  counts: {startups: number; products: number}
}

/** `drafts.abc` / `versions.release.abc` → `abc` */
export const pub = (id: string) => id.replace(/^(drafts\.|versions\.[^.]+\.)/, '')
const uniq = (ids: string[]) => [...new Set(ids)]

/** All copies (published, draft, release versions) of the given documents. Run with perspective "raw". */
export const COPIES_OF = `*[_type == $type && (_id in $ids || _id in $drafts || _id in path($versions))]._id`
export const STARTUPS_OF_CRAFT = `*[_type == "startup" && craft._ref == $id]._id`
export const PRODUCTS_OF = `*[_type == "product" && startup._ref in $owners]._id`

type Fetch = <T>(query: string, params: Record<string, unknown>) => Promise<T>

/** Reads the database (3 small queries, whatever the number of records) and lists everything that has to go. */
export async function loadPlan(fetch: Fetch, type: CascadeType, id: string): Promise<Plan> {
  const rootId = pub(id)
  const roots = await fetch<string[]>(COPIES_OF, {
    type,
    ids: [rootId],
    drafts: [`drafts.${rootId}`],
    versions: `versions.*.${rootId}`,
  })
  const startups = type === 'craft' ? await fetch<string[]>(STARTUPS_OF_CRAFT, {id: rootId}) : []
  const owners = type === 'craft' ? uniq(startups.map(pub)) : [rootId]
  const products = owners.length ? await fetch<string[]>(PRODUCTS_OF, {owners}) : []
  return {
    ids: {
      products: uniq(products),
      startups: uniq(startups),
      // the open document always goes, even when the query could not see it
      roots: uniq([rootId, `drafts.${rootId}`, ...roots]),
    },
    counts: {startups: uniq(startups.map(pub)).length, products: uniq(products.map(pub)).length},
  }
}

/** One transaction is all-or-nothing, so up to this many deletes always go in a single one. */
export const MAX_PER_TRANSACTION = 2500

/**
 * The batches to commit, in order.
 * Normal sizes (40 workshops × 30 products ≈ 2 400 documents with drafts): ONE batch → one atomic transaction, nothing
 * is ever half deleted. Only a much bigger craft is split, children first (products, workshops, then the craft), so even
 * then no reference is left pointing at a deleted document.
 */
export function toBatches(plan: Plan, max = MAX_PER_TRANSACTION): string[][] {
  const all = [...plan.ids.products, ...plan.ids.startups, ...plan.ids.roots]
  if (all.length <= max) return [all]
  const batches: string[][] = []
  for (const group of [plan.ids.products, plan.ids.startups, plan.ids.roots])
    for (let i = 0; i < group.length; i += max) batches.push(group.slice(i, i + max))
  return batches
}
