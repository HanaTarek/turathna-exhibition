import {defineType} from 'sanity'
import {fileType, maxSizeMB, minWidth} from './validation'

/**
 * A video the editor uploads as a normal .mp4.
 * You never touch `hlsUrl` / `hlsSource`: the GitHub Action (scripts/process-videos.mjs) converts the mp4 into an
 * adaptive HLS stream, uploads it to Cloudflare R2 and writes those two fields back. Until it has finished
 * (a few minutes) the website simply plays the mp4, so nothing is ever "missing".
 * The field names `file`, `hlsUrl`, `hlsSource` and the type name `videoUpload` are used by that script: do not rename them.
 */
export const videoUpload = defineType({
  name: 'videoUpload',
  title: 'Video',
  type: 'object',
  fields: [
    {
      name: 'file',
      title: 'Video file (.mp4)',
      type: 'file',
      options: {accept: 'video/mp4'},
      validation: (r) => [
        r.custom(fileType('an .mp4 video', 'mp4')),
        r.custom(maxSizeMB(200)).warning(),
      ],
      description: 'Upload the original mp4. It is converted to adaptive streaming automatically after you Publish.',
    },
    {
      name: 'poster',
      title: 'Poster image',
      type: 'image',
      validation: (r) =>
        r
          .custom((v: any, ctx: any) => {
            if (ctx.parent?.file?.asset && !v?.asset) return 'Add a poster, or the video starts as a blank box.'
            return minWidth(1000)(v)
          })
          .warning(),
      description: 'Shown before the video starts. 16:9, about 1000px wide.',
    },
    {
      name: 'hlsUrl',
      title: 'Streaming address (automatic)',
      type: 'url',
      readOnly: true,
      description: 'Filled in by the converter. Empty = still converting, the plain mp4 is used meanwhile.',
    },
    {
      name: 'hlsSource',
      title: 'Converted from (automatic)',
      type: 'string',
      readOnly: true,
    },
  ],
  preview: {
    select: {hls: 'hlsUrl', file: 'file.asset._ref', media: 'poster'},
    prepare: ({hls, file, media}) => ({
      title: !file ? 'No video yet' : hls ? 'Video · streaming ready ✓' : 'Video · converting… (mp4 plays meanwhile)',
      media,
    }),
  },
})
