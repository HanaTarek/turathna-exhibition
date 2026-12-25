import {defineField, defineType} from 'sanity'
import {fileType, maxSizeMB, minWidth, requiredText, shortText} from './validation'

const req = (r: any) => r.required()

/** The page headings. All optional: anything left empty falls back to the defaults in src/lib/crafts/defaults.js */
const COPY_KEYS: [string, string][] = [
  ['tag', 'Small tagline under the title'],
  ['videosAria', 'Videos section label (screen readers)'],
  ['guideTitle', 'Heading: "Discover the craft"'],
  ['kindsTitle', 'Heading: kinds of this craft'],
  ['startupsTitle', 'Heading: the workshops'],
  ['startupsSub', 'Sentence under the workshops heading'],
  ['compareTitle', 'Heading: how the workshops differ'],
  ['productsTitle', 'Heading: the products'],
  ['productsSub', 'Sentence under the products heading'],
]

export const craft = defineType({
  name: 'craft',
  title: 'Craft',
  type: 'document',
  groups: [
    {name: 'card', title: '1 · Card & status', default: true},
    {name: 'videos', title: '2 · Craft videos'},
    {name: 'guide', title: '3 · About, materials, tools, stages'},
    {name: 'copy', title: '4 · Page headings (optional)'},
  ],
  fields: [
    defineField({
      name: 'showOnSite',
      title: 'Show on the site',
      type: 'boolean',
      initialValue: true,
      description: 'Turn off to hide this craft completely. Rounds never hide a craft.',
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      group: 'card',
      initialValue: 'coming-soon',
      options: {
        list: [
          {title: 'Published — page is open', value: 'published'},
          {title: 'Coming soon — card only, no page', value: 'coming-soon'},
        ],
        layout: 'radio',
      },
      validation: req,
    }),
    defineField({
      name: 'order',
      title: 'Position on the crafts screen',
      type: 'number',
      group: 'card',
      description: '1 = first card, 2 = second …',
      validation: (r) => [
        r.required().integer().min(1),
        r
          .custom(async (order: number | undefined, ctx: any) => {
            if (!order) return true
            const id = ctx.document._id.replace(/^drafts\./, '')
            const other = await ctx
              .getClient({apiVersion: '2024-01-01'})
              .fetch('count(*[_type == "craft" && order == $order && !(_id in [$id, "drafts." + $id])])', {order, id})
            return other ? 'Another craft already has this position.' : true
          })
          .warning(),
      ],
    }),
    defineField({
      name: 'label',
      title: 'Card name',
      type: 'localeString',
      group: 'card',
      description: 'Short name on the card, e.g. Rugs / السجاد',
      validation: shortText(30, requiredText),
    }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      group: 'card',
      description: 'Becomes /hraf/<this>. Click Generate. Lowercase English letters, digits and hyphens only. Do not change it after publishing.',
      options: {source: 'label.en', maxLength: 80},
      validation: (r) =>
        r.required().custom((v: any) =>
          !v?.current || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.current)
            ? true
            : 'Use only lowercase letters, digits and single hyphens',
        ),
    }),
    defineField({name: 'teaser', title: 'Card subtitle', type: 'localeString', group: 'card'}),
    defineField({name: 'title', title: 'Page heading', type: 'localeString', group: 'card', description: 'e.g. Rug Making / صناعة السجاد'}),
    defineField({
      name: 'cardImage',
      title: 'Card image',
      type: 'image',
      group: 'card',
      options: {hotspot: true},
      validation: (r) => [
        r.custom((v: any) => (v?.asset ? true : 'The card has no picture.')).warning(),
        r.custom(minWidth(800)).warning(),
      ],
    }),
    defineField({
      name: 'cardVideo',
      title: 'Card video (short loop, plain mp4)',
      type: 'file',
      group: 'card',
      options: {accept: 'video/mp4'},
      validation: (r) => [r.custom(fileType('an .mp4 video', 'mp4')), r.custom(maxSizeMB(5)).warning()],
      description: 'Optional small looping clip on the card. Keep it short (a few seconds, under ~5 MB). It is NOT converted to streaming.',
    }),

    defineField({
      name: 'videos',
      title: 'Videos about the craft itself',
      type: 'array',
      group: 'videos',
      description:
        'Descriptive videos of the craft. Videos that belong to a workshop are added on the WORKSHOP instead — they appear here automatically.',
      of: [
        {
          type: 'object',
          name: 'craftVideo',
          title: 'Craft video',
          fields: [
            {name: 'title', title: 'Title', type: 'localeString'},
            {name: 'message', title: 'Sentence shown before it plays', type: 'localeString'},
            {
              name: 'video',
              title: 'Video',
              type: 'videoUpload',
              validation: (r: any) => r.custom((v: any) => (v?.file?.asset ? true : 'Upload the video file, or remove this item.')),
            },
          ],
          preview: {
            select: {ar: 'title.ar', en: 'title.en', media: 'video.poster'},
            prepare: ({ar, en, media}: any) => ({title: en || ar || 'Untitled video', subtitle: ar, media}),
          },
        },
      ],
    }),

    defineField({
      name: 'guide',
      title: 'About the craft',
      type: 'object',
      group: 'guide',
      options: {collapsible: false},
      fields: [
        {name: 'aboutLead', title: 'Introduction', type: 'localeText'},
        {name: 'aboutLocal', title: 'Where it is practised in Egypt', type: 'localeText'},
        {
          name: 'kinds',
          title: 'Kinds of this craft',
          type: 'array',
          of: [{type: 'nameAndText'}],
        },
        {name: 'materials', title: 'Materials', type: 'array', of: [{type: 'nameAndText'}]},
        {name: 'tools', title: 'Tools', type: 'array', of: [{type: 'nameAndText'}]},
        {
          name: 'stages',
          title: 'Stages (shown numbered, in this order)',
          type: 'array',
          of: [{type: 'nameAndText'}],
        },
      ],
    }),

    defineField({
      name: 'copy',
      title: 'Page headings',
      type: 'object',
      group: 'copy',
      description: 'Leave everything empty to use the neutral defaults.',
      options: {collapsible: true, collapsed: true},
      fields: COPY_KEYS.map(([name, title]) => ({name, title, type: 'localeString'})),
    }),
  ],
  orderings: [{title: 'Screen order', name: 'order', by: [{field: 'order', direction: 'asc'}]}],
  preview: {
    select: {ar: 'label.ar', en: 'label.en', status: 'status', media: 'cardImage'},
    prepare: ({ar, en, status, media}: any) => ({
      title: en || ar || 'Untitled craft',
      subtitle: `${status === 'published' ? '● Published' : '○ Coming soon'}${ar ? ' · ' + ar : ''}`,
      media,
    }),
  },
})
