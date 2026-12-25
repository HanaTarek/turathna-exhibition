import {defineArrayMember, defineField, defineType} from 'sanity'
import {minWidth, requiredText, shortText, tagList} from './validation'

/**
 * “About the exhibition”: the sections under the hall on the home screen (the visitor taps the arrow and scrolls down).
 * ONE document for the whole site (see structure.ts). Every section is drawn only when it has content:
 * to hide a section, empty its list; to hide a number, delete it.
 */

const GROUPS = [
  {name: 'intro', title: '1 · Opening', default: true},
  {name: 'numbers', title: '2 · Numbers'},
  {name: 'mission', title: '3 · Mission'},
  {name: 'participation', title: '4 · Who took part'},
  {name: 'guests', title: '5 · Guests'},
  {name: 'services', title: '6 · Services'},
  {name: 'crafts', title: '7 · Crafts & photos'},
  {name: 'visit', title: '8 · Plan a visit'},
]

/** The three lines every section starts with: small label · big title · one line of intro. */
const sectionHead = (prefix: string, group: string, example: string) => [
  defineField({
    name: `${prefix}Eyebrow`,
    title: 'Small label above the title',
    type: 'localeString',
    group,
    description: 'Optional and short, e.g. "رسالتنا" / "Our mission".',
  }),
  defineField({name: `${prefix}Title`, title: 'Title', type: 'localeString', group, description: `e.g. ${example}`}),
  defineField({name: `${prefix}Lead`, title: 'One line of introduction', type: 'localeString', group}),
]

/** The drawn icons a card can wear. The names are what the editor sees; the values are what the site knows. */
const ICONS = [
  {title: 'Woman / empowerment', value: 'women'},
  {title: 'Heritage / vase', value: 'heritage'},
  {title: 'Growth / chart', value: 'growth'},
  {title: 'Export / globe', value: 'export'},
  {title: 'People / community', value: 'community'},
  {title: 'Brand / design', value: 'design'},
  {title: 'Digital / screen', value: 'digital'},
  {title: 'Network / connections', value: 'network'},
]
const iconField = defineField({
  name: 'icon',
  title: 'Icon',
  type: 'string',
  options: {list: ICONS, layout: 'dropdown'},
  description: 'Optional. A small drawing shown on the card.',
})

const arEn = {select: {ar: 'title.ar', en: 'title.en'}}
const byTitle = ({ar, en}: any) => ({title: en || ar || 'Untitled', subtitle: ar && en ? ar : ''})

/* ---- building blocks of the lists ---- */
export const aboutStat = defineType({
  name: 'aboutStat',
  title: 'Number',
  type: 'object',
  description: 'A big number that counts up, e.g. +1000 exhibitors or 70% women.',
  fields: [
    defineField({name: 'value', title: 'Number', type: 'number', validation: (r: any) => r.required().min(0)}),
    defineField({name: 'prefix', title: 'Before the number (optional)', type: 'string', description: 'e.g. +'}),
    defineField({name: 'suffix', title: 'After the number (optional)', type: 'string', description: 'e.g. %'}),
    defineField({name: 'label', title: 'What it counts', type: 'localeString', validation: requiredText}),
  ],
  preview: {
    select: {value: 'value', prefix: 'prefix', suffix: 'suffix', ar: 'label.ar', en: 'label.en'},
    prepare: ({value, prefix, suffix, ar, en}: any) => ({title: `${prefix ?? ''}${value ?? ''}${suffix ?? ''}`, subtitle: en || ar}),
  },
})

export const aboutIconCard = defineType({
  name: 'aboutIconCard',
  title: 'Card',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'localeString', validation: requiredText}),
    defineField({name: 'text', title: 'Text', type: 'localeText'}),
    iconField,
  ],
  preview: {...arEn, prepare: byTitle},
})

export const aboutShare = defineType({
  name: 'aboutShare',
  title: 'Share of the whole',
  type: 'object',
  description: 'One slice of the bar. Together the slices should make 100%.',
  fields: [
    defineField({name: 'percent', title: 'Percent', type: 'number', validation: (r: any) => r.required().min(0).max(100)}),
    defineField({name: 'label', title: 'Name', type: 'localeString', validation: requiredText}),
    defineField({name: 'detail', title: 'Detail (optional)', type: 'localeString', description: 'e.g. "60 جمعية" / "60 associations".'}),
  ],
  preview: {
    select: {percent: 'percent', ar: 'label.ar', en: 'label.en'},
    prepare: ({percent, ar, en}: any) => ({title: `${percent ?? ''}% · ${en || ar || ''}`}),
  },
})

export const aboutRing = defineType({
  name: 'aboutRing',
  title: 'Percentage circle',
  type: 'object',
  fields: [
    defineField({name: 'percent', title: 'Percent', type: 'number', validation: (r: any) => r.required().min(0).max(100)}),
    defineField({name: 'label', title: 'What it shows', type: 'localeString', validation: requiredText}),
  ],
  preview: {
    select: {percent: 'percent', ar: 'label.ar', en: 'label.en'},
    prepare: ({percent, ar, en}: any) => ({title: `${percent ?? ''}% · ${en || ar || ''}`}),
  },
})

export const aboutGuest = defineType({
  name: 'aboutGuest',
  title: 'Guest pavilion',
  type: 'object',
  fields: [
    defineField({name: 'name', title: 'Name', type: 'localeString', validation: requiredText}),
    defineField({name: 'note', title: 'One line about it', type: 'localeString'}),
    defineField({name: 'badge', title: 'Highlight (optional)', type: 'localeString', description: 'e.g. "ضيف الشرف" / "Guest of honour". A card with a highlight stands out.'}),
    defineField({name: 'flag', title: 'Flag or logo (optional)', type: 'image'}),
  ],
  preview: {select: {ar: 'name.ar', en: 'name.en', media: 'flag'}, prepare: ({media, ...t}: any) => ({...byTitle(t), media})},
})

export const aboutRow = defineType({
  name: 'aboutRow',
  title: 'Line',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Label', type: 'localeString', description: 'e.g. "المواعيد" / "Hours"', validation: requiredText}),
    defineField({name: 'value', title: 'Value', type: 'localeString', validation: requiredText}),
  ],
  preview: {
    select: {l: 'label.en', la: 'label.ar', v: 'value.en', va: 'value.ar'},
    prepare: ({l, la, v, va}: any) => ({title: l || la, subtitle: v || va}),
  },
})

/* ---- the document ---- */
export const aboutExhibition = defineType({
  name: 'aboutExhibition',
  title: 'About the exhibition',
  type: 'document',
  groups: GROUPS,
  fields: [
    // 1 · opening
    defineField({name: 'edition', title: 'Edition (small gold label)', type: 'localeString', group: 'intro', description: 'e.g. "الدورة الثامنة · ٢٠٢٦" / "8th edition · 2026".'}),
    defineField({name: 'title', title: 'Title', type: 'localeString', group: 'intro', validation: requiredText, description: 'The big heading. Without it the whole section (and the arrow) is hidden.'}),
    defineField({name: 'slogan', title: 'Theme / slogan', type: 'localeString', group: 'intro', description: 'e.g. «أصل الحكاية».'}),
    defineField({name: 'lead', title: 'Introduction', type: 'localeText', group: 'intro', description: 'Two or three sentences: what the exhibition is.', validation: (r: any) => r.custom((v: any) => (v?.ar?.trim() || v?.en?.trim() ? true : 'Without an introduction or any other section, the whole About area stays hidden.')).warning()}),
    defineField({name: 'dates', title: 'Dates (only if the two days below are empty)', type: 'localeString', group: 'intro'}),
    defineField({
      name: 'roundYear',
      title: 'Round year',
      type: 'number',
      group: 'intro',
      description: 'Which round this is, e.g. 2027. It decides which workshops show. Leave empty to use the year of the first day.',
      validation: (r: any) => r.integer().min(2026),
    }),
    defineField({name: 'startDate', title: 'First day (runs the countdown)', type: 'date', group: 'intro', description: 'To announce the next round, enter its dates and Publish. After the last day the site says so by itself.'}),
    defineField({
      name: 'endDate',
      title: 'Last day',
      type: 'date',
      group: 'intro',
      validation: (r: any) => [
        r.custom((end: string | undefined, ctx: any) => {
          const start = ctx.document?.startDate
          return !start || !end || end >= start || 'The last day is before the first day.'
        }),
        r
          .custom((end: string | undefined, ctx: any) =>
            !ctx.document?.startDate === !end ? true : 'Fill in both days, or the countdown will not show.',
          )
          .warning(),
      ],
    }),
    defineField({name: 'venue', title: 'Place', type: 'localeString', group: 'intro'}),
    defineField({
      name: 'heroImage',
      title: 'Opening photo (optional)',
      type: 'image',
      options: {hotspot: true},
      group: 'intro',
      validation: (r: any) => r.custom(minWidth(2000)).warning(),
      description: 'A wide photo of the exhibition, at least 2000 px across. Use the hotspot to mark what must stay visible.',
    }),

    // 2 · numbers
    defineField({
      name: 'stats',
      title: 'Big numbers',
      type: 'array',
      of: [defineArrayMember({type: 'aboutStat'})],
      group: 'numbers',
      description: 'Three or four work best. They count up when the visitor reaches them.',
      validation: (r: any) => r.max(6),
    }),

    // 3 · mission
    ...sectionHead('mission', 'mission', '"لماذا نقيم تراثنا؟" / "Why Turathna?"'),
    defineField({name: 'missionItems', title: 'Cards', type: 'array', of: [defineArrayMember({type: 'aboutIconCard'})], group: 'mission', description: 'Four cards fit best.'}),

    // 4 · who took part
    ...sectionHead('participation', 'participation', '"من شارك في المعرض؟" / "Who took part?"'),
    defineField({name: 'participationShares', title: 'The bar (slices of 100%)', type: 'array', of: [defineArrayMember({type: 'aboutShare'})], group: 'participation', validation: (r: any) => r.custom((v: any[] | undefined) => {
      if (!v?.length) return true
      const total = v.reduce((sum, s) => sum + (s.percent || 0), 0)
      return Math.abs(total - 100) < 0.5 || `The slices add up to ${total}%, not 100%.`
    }).warning()}),
    defineField({name: 'participationRings', title: 'Percentage circles', type: 'array', of: [defineArrayMember({type: 'aboutRing'})], group: 'participation', validation: (r: any) => r.max(5)}),

    // 5 · guests
    ...sectionHead('guests', 'guests', '"أجنحة من الأشقاء والأصدقاء" / "Pavilions from friends"'),
    defineField({name: 'guests', title: 'Guest pavilions', type: 'array', of: [defineArrayMember({type: 'aboutGuest'})], group: 'guests'}),

    // 6 · services
    ...sectionHead('services', 'services', '"مركز تراثنا للتنمية" / "Turathna Development Center"'),
    defineField({name: 'services', title: 'Services', type: 'array', of: [defineArrayMember({type: 'aboutIconCard'})], group: 'services'}),

    // 7 · crafts & photos
    ...sectionHead('crafts', 'crafts', '"حرف ومنتجات من كل أنحاء مصر" / "Crafts from all over Egypt"'),
    defineField({name: 'craftTags', title: 'Crafts and products (short names)', type: 'localeStringList', group: 'crafts', validation: tagList, description: 'They scroll across the screen like a ribbon. Add the same crafts in both languages.'}),
    defineField({
      name: 'gallery',
      title: 'Photos of the exhibition',
      type: 'array',
      group: 'crafts',
      description: 'Optional. Visitors swipe through them. Wide photos, at least 1600 px across.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          validation: (r: any) => [
            r.custom((v: any) => (v?.asset ? true : 'Upload a photo, or remove this item.')).warning(),
            r.custom(minWidth(1600)).warning(),
          ],
          fields: [defineField({name: 'caption', title: 'Caption (optional)', type: 'localeString'})],
          preview: {select: {ar: 'caption.ar', en: 'caption.en', media: 'asset'}, prepare: ({media, ...t}: any) => ({...byTitle({ar: t.ar, en: t.en}), media})},
        }),
      ],
    }),

    // 8 · plan a visit
    ...sectionHead('visit', 'visit', '"نلقاك في التجمع الخامس" / "See you in New Cairo"'),
    defineField({name: 'visitRows', title: 'Lines (date, place, hours, entry …)', type: 'array', of: [defineArrayMember({type: 'aboutRow'})], group: 'visit'}),
    defineField({
      name: 'qrUrl',
      title: 'QR code link (optional)',
      type: 'url',
      group: 'visit',
      description: 'A QR code is drawn for this address, so a visitor can take the page on their phone. Start with https://',
      validation: (r: any) => r.uri({scheme: ['https', 'http']}),
    }),
    defineField({name: 'qrCaption', title: 'Under the QR code', type: 'localeString', group: 'visit', description: 'e.g. "تابع تراثنا" / "Follow Turathna".'}),
    defineField({name: 'source', title: 'Source line (small, at the very end)', type: 'localeString', group: 'visit'}),
  ],
  preview: {
    prepare: () => ({title: 'About the exhibition', subtitle: 'The sections under the hall'}),
  },
})

/** Everything this file adds to the schema, for schemaTypes/index.ts. */
export const aboutTypes = [aboutStat, aboutIconCard, aboutShare, aboutRing, aboutGuest, aboutRow, aboutExhibition]
