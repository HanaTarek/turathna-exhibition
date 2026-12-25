/**
 * Shared Studio validations.
 * Error (red)    = blocks Publish: the site would break, or hide the content.
 * Warning (yellow) = can still publish: the site copes, but it will not look its best.
 */
const API = '2024-01-01'
const ARABIC = /[\u0600-\u06FF]/
const LATIN = /[A-Za-z]/

const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0
const anyText = (v: any) => (Array.isArray(v) ? v.some(filled) : filled(v))

/* ---- Arabic / English text ---- */
const needText = (v: any) =>
  anyText(v?.ar) || anyText(v?.en) ? true : 'Required: write it in Arabic and English.'

const bothLanguages = (v: any) => {
  const ar = anyText(v?.ar)
  const en = anyText(v?.en)
  if (ar === en) return true
  return `${ar ? 'English' : 'Arabic'} is empty, so visitors will see the ${ar ? 'Arabic' : 'English'} text instead.`
}

const rightLanguage = (v: any) => {
  const ar = [v?.ar ?? []].flat().join(' ')
  const en = [v?.en ?? []].flat().join(' ')
  if (ARABIC.test(en)) return 'The English box contains Arabic letters.'
  if (LATIN.test(ar) && !ARABIC.test(ar)) return 'The Arabic box has no Arabic letters.'
  return true
}

const tooLong = (max: number) => (v: any) =>
  (v?.ar?.length ?? 0) > max || (v?.en?.length ?? 0) > max
    ? `Keep it under ${max} characters so it fits on the screen.`
    : true

/** Optional text: language warnings only. */
export const optionalText = (r: any) => [
  r.custom(bothLanguages).warning(),
  r.custom(rightLanguage).warning(),
]
/** Required text: at least one language (error), both recommended (warning). */
export const requiredText = (r: any) => [r.custom(needText), ...optionalText(r)]
/** Add a length warning: shortText(30) or shortText(30, requiredText) */
export const shortText =
  (max: number, base: (r: any) => any[] = optionalText) =>
  (r: any) => [...base(r), r.custom(tooLong(max)).warning()]

export const tagList = (r: any) => [
  ...optionalText(r),
  r
    .custom((v: any) =>
      v?.ar?.length && v?.en?.length && v.ar.length !== v.en.length
        ? `The lists differ: ${v.ar.length} in Arabic, ${v.en.length} in English.`
        : true,
    )
    .warning(),
]

/* ---- files and images ----
   An asset id carries its details: image-<hash>-<width>x<height>-<ext> and file-<hash>-<ext> */
const extOf = (v: any): string => v?.asset?._ref?.split('-').pop() ?? ''

/** `accept` only filters the file picker, so check the type again here. */
export const fileType =
  (label: string, ...exts: string[]) =>
  (v: any) =>
    !v?.asset?._ref || exts.includes(extOf(v)) ? true : `This must be ${label}.`

export const maxSizeMB = (mb: number) => async (v: any, ctx: any) => {
  const id = v?.asset?._ref
  if (!id) return true
  const size = await ctx.getClient({apiVersion: API}).fetch('*[_id == $id][0].size', {id})
  return size > mb * 1024 * 1024
    ? `This file is ${(size / 1024 / 1024).toFixed(1)} MB. Keep it under ${mb} MB so it loads quickly.`
    : true
}

export const minWidth = (px: number) => (v: any) => {
  const match = v?.asset?._ref?.match(/-(\d+)x(\d+)-/)
  return match && Number(match[1]) < px
    ? `This photo is ${match[1]} px wide and may look blurry. Use at least ${px} px.`
    : true
}

export const roughlySquare = (v: any) => {
  const match = v?.asset?._ref?.match(/-(\d+)x(\d+)-/)
  if (!match) return true
  const ratio = Number(match[1]) / Number(match[2])
  return ratio >= 0.8 && ratio <= 1.25 ? true : 'A square photo looks best here.'
}
