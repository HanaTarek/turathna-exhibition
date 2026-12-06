/**
 * THE ONLY FILE YOU EDIT AFTER CREATING YOUR SANITY PROJECT.
 * Paste the Project ID from https://www.sanity.io/manage (it is public, not a secret).
 */
export const projectId = '72xq56mx'
export const dataset = 'production'

/** Your Studio address will be https://<studioHost>.sanity.studio  (lowercase letters, digits, hyphens; must be unique worldwide) */
export const studioHost = 'turathna'

if (!/^[a-z0-9-]+$/.test(projectId)) {
  throw new Error(
    'studio/project.ts: put your real Sanity Project ID in `projectId` (see SANITY_SETUP.md, step 2). It looks like "k3x9a2bd".',
  )
}
