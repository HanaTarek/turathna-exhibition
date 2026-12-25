import {defineField, defineType} from 'sanity'
import {minWidth, requiredText, shortText} from './validation'

const req = (r: any) => r.required()

export const startup = defineType({
  name: 'startup',
  title: 'Startup / Workshop',
  type: 'document',
  fields: [
    defineField({
      name: 'craft',
      title: 'Craft it belongs to',
      type: 'reference',
      to: [{type: 'craft'}],
      description: 'The workshop appears on that craft\'s page.',
      validation: req,
    }),
    defineField({
      name: 'inExhibition',
      title: 'Show on the site',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'rounds',
      title: 'Rounds it takes part in',
      type: 'array',
      of: [{type: 'number'}],
      // 2026 up to next year, worked out when the Studio opens: nothing to update in the code
      options: {list: Array.from({length: new Date().getFullYear() - 2024}, (_, i) => ({title: String(2026 + i), value: 2026 + i}))},
      initialValue: [],
      description: 'Tick the new year for every workshop that is coming. Keep the old ticks. A workshop that misses 2 finished rounds is deleted automatically, with its products.',
      validation: (r) => r.required().min(1).unique(),
    }),
    defineField({name: 'name', title: 'Name', type: 'localeString', validation: shortText(40, requiredText)}),
    defineField({name: 'mark', title: 'Badge letter (used until a logo is added)', type: 'localeString', validation: shortText(2)}),
    defineField({name: 'logo', title: 'Logo', type: 'image', validation: (r) => r.custom(minWidth(400)).warning()}),
    defineField({name: 'about', title: 'About', type: 'localeText'}),
    defineField({
      name: 'handle',
      title: 'Instagram handle (without @)',
      type: 'string',
      validation: (r) =>
        r
          .custom((v: string | undefined) =>
            !v || /^[A-Za-z0-9._]{1,30}$/.test(v) ? true : 'Only the username: no @, no spaces, no link.',
          )
          .warning(),
    }),
    defineField({
      name: 'url',
      title: 'Instagram / website link',
      type: 'url',
      validation: (r) => r.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'qr',
      title: 'QR code image',
      type: 'image',
      validation: (r) => r.custom(minWidth(600)).warning(),
    }),
    defineField({name: 'makes', title: 'What it makes (short tags)', type: 'localeStringList'}),
    defineField({
      name: 'compare',
      title: 'Comparison table row',
      type: 'object',
      description: 'Shown in "how do the workshops differ?". Leave empty to hide this workshop from the table.',
      options: {collapsible: true, collapsed: true},
      fields: [
        {name: 'makes', title: 'Makes', type: 'localeString'},
        {name: 'style', title: 'Style', type: 'localeString'},
        {name: 'bestFor', title: 'Best for', type: 'localeString'},
      ],
    }),
    defineField({
      name: 'video',
      title: 'Workshop video',
      type: 'videoUpload',
      description: 'Optional. It appears in the craft\'s video slideshow and on this workshop\'s card.',
    }),
  ],
  preview: {
    select: {ar: 'name.ar', en: 'name.en', craft: 'craft.label.en', media: 'logo'},
    prepare: ({ar, en, craft, media}: any) => ({
      title: en || ar || 'Untitled workshop',
      subtitle: [craft, ar].filter(Boolean).join(' · '),
      media,
    }),
  },
})
