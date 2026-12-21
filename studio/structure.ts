import type {StructureBuilder, StructureResolver} from 'sanity/structure'

/** `drafts.abc` / `versions.release.abc` → `abc` (references always point at the published id) */
const pub = (id: string) => id.replace(/^(drafts\.|versions\.[^.]+\.)/, '')

const API = '2024-01-01'

/**
 * The workshops of ONE craft, filtered by the database (never "all workshops, then hide").
 *  - `child`: what a click on a workshop opens. Leave it out to open the workshop itself (Workshops section).
 *  - `canCreate`: show the "+" that creates a workshop already attached to this craft.
 */
const startupsOf = (
  S: StructureBuilder,
  craftId: string,
  {title, child, canCreate}: {title: string; child?: (startupId: string) => any; canCreate: boolean},
) => {
  const list = S.documentList()
    .id(`startups-of-${craftId}`)
    .title(title)
    .apiVersion(API)
    .schemaType('startup')
    .filter('_type == "startup" && craft._ref == $craftId')
    .params({craftId})
    .defaultOrdering([{field: 'name.en', direction: 'asc'}])
    .initialValueTemplates(canCreate ? [S.initialValueTemplateItem('startup-for-craft', {craftId})] : [])
  return child ? list.child((startupId) => child(pub(startupId))) : list
}

/** The products of ONE workshop. New products are created already attached to it. */
const productsOf = (S: StructureBuilder, startupId: string) =>
  S.documentList()
    .id(`products-of-${startupId}`)
    .title('Products')
    .apiVersion(API)
    .schemaType('product')
    .filter('_type == "product" && startup._ref == $startupId')
    .params({startupId})
    .defaultOrdering([{field: '_createdAt', direction: 'asc'}])
    .initialValueTemplates([S.initialValueTemplateItem('product-for-startup', {startupId})])

/** The first step of both flows: pick a craft (in the order of the crafts screen). */
const pickCraft = (S: StructureBuilder, title: string) =>
  S.documentTypeList('craft')
    .title(title)
    .apiVersion(API)
    .defaultOrdering([{field: 'order', direction: 'asc'}])
    .initialValueTemplates([]) // crafts are created in the "Crafts" section, not here

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('craft').title('Crafts'),

      // Workshops: craft → its workshops → the workshop
      S.listItem()
        .id('workshops')
        .title('Workshops')
        .schemaType('startup')
        .child(
          pickCraft(S, 'Workshops · pick a craft').child((craftId) =>
            startupsOf(S, pub(craftId), {title: 'Workshops', canCreate: true}),
          ),
        ),

      // Products: craft → workshop → its products → the product
      S.listItem()
        .id('products')
        .title('Products')
        .schemaType('product')
        .child(
          pickCraft(S, 'Products · pick a craft').child((craftId) =>
            startupsOf(S, pub(craftId), {
              title: 'Products · pick a workshop',
              canCreate: false,
              child: (startupId) => productsOf(S, startupId),
            }),
          ),
        ),

      S.divider(),
      S.documentTypeListItem('announcement').title('Announcements'),

      // ONE document, opened directly (no list): the sections under the hall on the home screen
      S.listItem()
        .id('about')
        .title('About the exhibition')
        .schemaType('aboutExhibition')
        .child(S.document().schemaType('aboutExhibition').documentId('aboutExhibition').title('About the exhibition')),
    ])
