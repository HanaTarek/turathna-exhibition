import {defineField, defineType} from 'sanity'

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
      description: 'Tick the new year for every workshop that is coming. Keep the old ticks: they are the history.',
      validation: req,
    }),
    defineField({name: 'name', title: 'Name', type: 'localeString', validation: req}),
    defineField({name: 'mark', title: 'Badge letter (used until a logo is added)', type: 'localeString'}),
    defineField({name: 'logo', title: 'Logo', type: 'image'}),
    defineField({name: 'about', title: 'About', type: 'localeText'}),
    defineField({name: 'handle', title: 'Instagram handle (without @)', type: 'string'}),
    defineField({name: 'url', title: 'Instagram / website link', type: 'url'}),
    defineField({name: 'qr', title: 'QR code image', type: 'image'}),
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
