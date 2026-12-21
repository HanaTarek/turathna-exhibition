import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {projectId, dataset} from './project'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'
import {cascadeDelete} from './actions/cascadeDelete'

export default defineConfig({
  name: 'default',
  title: 'Turathna',
  projectId,
  dataset,
  plugins: [structureTool({structure}), visionTool()],
  schema: {
    types: schemaTypes,
    templates: (prev) => [
      ...prev,
      {
        id: 'product-for-startup',
        title: 'Product',
        schemaType: 'product',
        parameters: [{name: 'startupId', type: 'string'}],
        value: ({startupId}: {startupId: string}) => ({startup: {_type: 'reference', _ref: startupId}}),
      },
      {
        id: 'startup-for-craft',
        title: 'Startup / Workshop',
        schemaType: 'startup',
        parameters: [{name: 'craftId', type: 'string'}],
        value: ({craftId}: {craftId: string}) => ({craft: {_type: 'reference', _ref: craftId}}),
      },
    ],
  },
  document: {
    // replace the normal Delete on crafts and workshops with the cascading one
    actions: (prev, {schemaType}) => {
      if (schemaType === 'aboutExhibition') return prev.filter((a) => a.action !== 'delete' && a.action !== 'duplicate') // it must always exist
      return schemaType === 'craft' || schemaType === 'startup'
        ? prev.map((a) => (a.action === 'delete' ? cascadeDelete : a))
        : prev
    },
    // products are only created from "Products → craft → workshop", so each one always has its workshop;
    // "About the exhibition" is a single document that already exists in the sidebar
    newDocumentOptions: (prev, {creationContext}) =>
      creationContext.type === 'global' ? prev.filter((t) => t.templateId !== 'product' && t.templateId !== 'aboutExhibition') : prev,
  },
})
