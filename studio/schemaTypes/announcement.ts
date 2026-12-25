import {defineField, defineType} from 'sanity'
import {minWidth, requiredText, shortText} from './validation'

/**
 * The banner at the top of the crafts screen (/hraf): an exhibition date, a discount, news.
 * Switch it on/off with "Show it", or set a start / end date and it appears and disappears by itself.
 */
export const announcement = defineType({
  name: 'announcement',
  title: 'Announcement banner',
  type: 'document',
  fields: [
    defineField({
      name: 'active',
      title: 'Show it',
      type: 'boolean',
      initialValue: true,
      description: 'Untick to hide the banner without deleting it. If two are shown, the one that started last wins.',
    }),
    defineField({
      name: 'badge',
      title: 'Highlight (small gold label)',
      type: 'localeString',
      validation: shortText(15),
      description: 'Optional and very short, e.g. "خصم ٢٠٪" / "20% off", "معرض" / "Exhibition", "جديد" / "New".',
    }),
    defineField({
      name: 'title',
      title: 'Headline',
      type: 'localeString',
      description: 'One short line, e.g. "معرض تراثنا للحرف" / "Turathna Crafts Exhibition".',
      validation: shortText(60, requiredText),
    }),
    defineField({
      name: 'details',
      title: 'Details (date, place, offer)',
      type: 'localeString',
      validation: shortText(90),
      description: 'One line, e.g. "٢٠–٢٥ ديسمبر · قاعة النيل" / "20–25 December · Nile Hall".',
    }),
    defineField({
      name: 'image',
      title: 'Background photo',
      type: 'image',
      options: {hotspot: true},
      validation: (r) => r.custom(minWidth(2000)).warning(),
      description:
        'A wide photo, at least 2000 px across. Do NOT write text inside the picture: the headline and details are written above and shown over it, in both languages. Use the hotspot to mark the part that must stay visible.',
    }),
    defineField({
      name: 'startsAt',
      title: 'Starts showing at (optional)',
      type: 'datetime',
      description: 'Empty = it shows as soon as it is published.',
    }),
    defineField({
      name: 'endsAt',
      title: 'Stops showing at (optional)',
      type: 'datetime',
      description: 'Empty = it stays until you untick "Show it". The kiosk hides it by itself, no need to be there.',
      validation: (r: any) => [
        r.custom((end: string | undefined, ctx: any) =>
          !end || !ctx.document?.startsAt || end > ctx.document.startsAt ? true : 'The end must be after the start.',
        ),
        r
          .custom((end: string | undefined) =>
            end && Date.parse(end) < Date.now() ? 'This date has passed, so the banner will not show.' : true,
          )
          .warning(),
      ],
    }),
  ],
  preview: {
    select: {ar: 'title.ar', en: 'title.en', active: 'active', end: 'endsAt', media: 'image'},
    prepare: ({ar, en, active, end, media}: any) => ({
      title: en || ar || 'Untitled announcement',
      subtitle: [active === false ? 'Hidden' : 'Shown', end ? `until ${String(end).slice(0, 10)}` : '', ar]
        .filter(Boolean)
        .join(' · '),
      media,
    }),
  },
})
