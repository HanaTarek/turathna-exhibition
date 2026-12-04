/**
 * Source #2: Sanity, read over its plain HTTP query API (no extra npm package needed).
 * Turn it on with:  CRAFTS_SOURCE=sanity  SANITY_PROJECT_ID=…  (SANITY_DATASET, SANITY_API_VERSION, SANITY_READ_TOKEN optional;
 * a token is only needed for a private dataset).
 * Field names below must match your Sanity `craft` schema, whose shape is described at the top of normalize.js.
 */
const projectId = process.env.SANITY_PROJECT_ID;
const dataset = process.env.SANITY_DATASET ?? "production";
const apiVersion = process.env.SANITY_API_VERSION ?? "2024-01-01";
const token = process.env.SANITY_READ_TOKEN;

/** Published documents only. With a token the API also returns drafts – they must never reach the kiosk. */
const LIVE = `_type == "craft" && !(_id in path("drafts.**"))`;

/** Light projection for the hub. */
const LIST = `*[${LIVE}]{
  "slug": slug.current, status, order, label, title, teaser,
  "cardImage": cardImage.asset->url, "cardVideo": cardVideo.asset->url
}`;

/** Full projection for one craft page. Dereferences assets to plain URLs so normalize.js sees strings. */
const ONE = `*[${LIVE} && slug.current == $slug][0]{
  "slug": slug.current, status, order, label, title, teaser,
  "cardImage": cardImage.asset->url, "cardVideo": cardVideo.asset->url, copy,
  "videos": videos[]{ "id": coalesce(id, _key), kind, "src": coalesce(file.asset->url, url), "poster": poster.asset->url, art, title, message },
  "guide": guide{
    about{ lead, local, kinds[]{ "id": coalesce(id, _key), art, name, text } },
    materials[]{ name, text }, tools[]{ name, text }, stages[]{ name, text }
  },
  "startups": startups[]{
    "id": coalesce(id, _key), name, mark, "logo": logo.asset->url, handle, url, "qr": qr.asset->url, videoId, about, makes, compare
  },
  "products": products[]{
    "id": coalesce(id, _key), startup, art, "image": image.asset->url, "model": model.asset->url, name, desc, specs
  }
}`;

async function query(groq, params = {}) {
  if (!projectId)
    throw new Error("CRAFTS_SOURCE=sanity needs SANITY_PROJECT_ID");
  const qs = new URLSearchParams({ query: groq });
  for (const [key, value] of Object.entries(params))
    qs.set(`$${key}`, JSON.stringify(value));
  const host = token ? "api" : "apicdn"; // the CDN host cannot serve private datasets
  const res = await fetch(
    `https://${projectId}.${host}.sanity.io/v${apiVersion}/data/query/${dataset}?${qs}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      next: { revalidate: 300, tags: ["crafts"] }, // the tag lets a Sanity webhook refresh the kiosk instantly later (revalidateTag)
    },
  );
  if (!res.ok) throw new Error(`Sanity query failed (${res.status})`);
  return (await res.json()).result;
}

export const sanitySource = {
  async list() {
    return (await query(LIST)) ?? [];
  },
  async get(slug) {
    return (await query(ONE, { slug })) ?? null;
  },
};
