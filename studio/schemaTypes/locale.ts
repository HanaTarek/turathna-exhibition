import {defineType} from 'sanity'

/** Short Arabic + English text (names, titles). The site shows the one for the visitor's language. */
export const localeString = defineType({
  name: 'localeString',
  title: 'Arabic / English text',
  type: 'object',
  options: {columns: 2},
  fields: [
    {name: 'ar', title: 'العربية', type: 'string'},
    {name: 'en', title: 'English', type: 'string'},
  ],
})

/** Longer Arabic + English text (descriptions). */
export const localeText = defineType({
  name: 'localeText',
  title: 'Arabic / English paragraph',
  type: 'object',
  fields: [
    {name: 'ar', title: 'العربية', type: 'text', rows: 4},
    {name: 'en', title: 'English', type: 'text', rows: 4},
  ],
})

/** A list of short phrases in both languages (e.g. what a workshop makes). */
export const localeStringList = defineType({
  name: 'localeStringList',
  title: 'Arabic / English list',
  type: 'object',
  fields: [
    {name: 'ar', title: 'العربية', type: 'array', of: [{type: 'string'}]},
    {name: 'en', title: 'English', type: 'array', of: [{type: 'string'}]},
  ],
})

/** A named item with a short explanation: a material, a tool, a stage of the craft. */
export const nameAndText = defineType({
  name: 'nameAndText',
  title: 'Name + explanation',
  type: 'object',
  fields: [
    {name: 'name', title: 'Name', type: 'localeString', validation: (r) => r.required()},
    {name: 'text', title: 'Explanation', type: 'localeText'},
  ],
  preview: {
    select: {ar: 'name.ar', en: 'name.en'},
    prepare: ({ar, en}) => ({title: en || ar || 'Untitled', subtitle: ar && en ? ar : ''}),
  },
})
