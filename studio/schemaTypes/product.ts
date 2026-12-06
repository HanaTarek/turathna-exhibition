import {defineField, defineType} from 'sanity'

const req = (r: any) => r.required()

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'startup',
      title: 'Startup / Workshop',
      type: 'reference',
      to: [{type: 'startup'}],
      description: 'The craft is taken from the workshop, so there is nothing else to pick.',
      validation: req,
    }),
    defineField({name: 'name', title: 'Name', type: 'localeString', validation: req}),
    defineField({name: 'desc', title: 'Description', type: 'localeText'}),
    defineField({name: 'image', title: 'Photo', type: 'image', options: {hotspot: true}, description: '4:3 or 1:1, about 1000px.'}),
    defineField({
      name: 'model',
      title: '3D model (optional)',
      type: 'file',
      options: {accept: '.glb,model/gltf-binary'},
      description: 'A .glb file, NOT Draco-compressed, ideally under 5 MB. When present, the product shows a 3D button.',
    }),
    defineField({name: 'material', title: 'Material', type: 'localeString'}),
    defineField({name: 'size', title: 'Size', type: 'localeString'}),
    defineField({name: 'technique', title: 'Technique', type: 'localeString'}),
  ],
  preview: {
    select: {ar: 'name.ar', en: 'name.en', startup: 'startup.name.en', model: 'model.asset._ref', media: 'image'},
    prepare: ({ar, en, startup, model, media}: any) => ({
      title: en || ar || 'Untitled product',
      subtitle: [startup, model ? '3D ✓' : ''].filter(Boolean).join(' · '),
      media,
    }),
  },
})
