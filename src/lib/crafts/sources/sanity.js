/**
 * Source #2: Sanity, read over its plain HTTP query API (no extra npm package needed).
 * Turn it on with:  CRAFTS_SOURCE=sanity  SANITY_PROJECT_ID=…  (SANITY_DATASET, SANITY_API_VERSION, SANITY_READ_TOKEN optional;
 * a token is only needed for a private dataset).
 * Field names below must match your Sanity `craft` schema, whose shape is described at the top of normalize.js.
 */
import { pickRound } from "../rounds";

const projectId = process.env.SANITY_PROJECT_ID;
const dataset = process.env.SANITY_DATASET ?? "production";
const apiVersion = process.env.SANITY_API_VERSION ?? "2024-01-01";
const token = process.env.SANITY_READ_TOKEN;

/** Published documents only. With a token the API also returns drafts – they must never reach the kiosk. */
const LIVE = `_type == "craft" && showOnSite != false && !(_id in path("drafts.**"))`;
const NOT_DRAFT = `!(_id in path("drafts.**"))`;

// The HLS stream when the converter has finished (scripts/process-videos.mjs), the plain mp4 until then.
const VID = `coalesce(video.hlsUrl, video.file.asset->url)`;
// Small, auto-format versions of images shown in plain <img> tags (next/image handles the others itself).
// The plain mp4, sent along ONLY when a stream exists, so the player can fall back to it if the stream fails.
const MP4 = `select(defined(video.hlsUrl) => video.file.asset->url)`;
const POSTER = `video.poster.asset->url + "?w=1000&auto=format"`;

export const LIST = `*[${LIVE}]|order(order asc, label.en asc){
  "slug": slug.current, status, order, label, title, teaser,
  "cardImage": cardImage.asset->url + "?w=1000&auto=format", "cardVideo": cardVideo.asset->url
}`;

export const ONE = `*[${LIVE} && slug.current == $slug][0]{
  "slug": slug.current, status, order, label, title, teaser, copy,
  "cardImage": cardImage.asset->url + "?w=1000&auto=format", "cardVideo": cardVideo.asset->url,
  "videos": coalesce(videos[]{ "id": _key, "kind": "report", "src": ${VID}, "fallback": ${MP4}, "poster": ${POSTER}, title, message }, [])
      + *[_type=="startup" && ${NOT_DRAFT} && craft._ref==^._id && defined(video.file)]|order(_createdAt asc){
          "id": _id + "-video", "kind": "startup", "src": ${VID}, "fallback": ${MP4}, "poster": ${POSTER}, "title": name, "message": about },
  "guide": { "about": { "lead": guide.aboutLead, "local": guide.aboutLocal,
                        "kinds": guide.kinds[]{ "id": _key, name, text, "image": image.asset->url + "?w=800&auto=format" } },
             "materials": guide.materials, "tools": guide.tools, "stages": guide.stages },
  "startups": *[_type=="startup" && ${NOT_DRAFT} && craft._ref==^._id]|order(_createdAt asc){
      "id": _id, name, mark, "logo": logo.asset->url + "?w=400&auto=format", handle, url,
      "qr": qr.asset->url + "?w=600&auto=format", about, makes, compare,
      "videoId": select(defined(video.file) => _id + "-video") },
  "products": *[_type=="product" && ${NOT_DRAFT} && startup->craft._ref==^._id]|order(_createdAt asc){
      "id": _id, "startup": startup._ref, "image": image.asset->url + "?w=1000&auto=format", "hasModel": defined(model.asset),
      "tryOn": tryOnType, "hasTryOnImage": defined(tryOnImage.asset), name }
}`;

// ONE product with everything its preview shows. The craft must still be published, like the craft page itself.
export const PRODUCT = `*[_type=="product" && _id==$id && ${NOT_DRAFT} && startup->craft->status=="published" && startup->craft->showOnSite != false][0]{
  "id": _id, name, desc, "image": image.asset->url + "?w=1000&auto=format",
  "poster": image.asset->url + "?w=1000&auto=format", "model": model.asset->url, "arModel": arModel.asset->url, arPlacement,
  "tryOn": tryOnType, "tryOnImage": tryOnImage.asset->url + "?w=1000", tryOnWidthCm, tryOnLengthCm, tryOnFaces,
  "specs": { "material": material, "size": size, "technique": technique },
  "startup": startup->{ "id": _id, name, mark, "logo": logo.asset->url + "?w=400&auto=format", handle, url,
      "qr": qr.asset->url + "?w=600&auto=format" },
  "craft": startup->craft->{ "slug": slug.current, label, title }
}`;

/** Cached until the next deploy. */
const tagged = (...tags) => ({ revalidate: false, tags: ["crafts", ...tags] });

/** Exported so lib/announcements.js can reuse the same project / token / caching rules. */
export async function query(
  groq,
  params = {},
  cache = { revalidate: false, tags: ["crafts"] },
) {
  if (!projectId)
    throw new Error("CRAFTS_SOURCE=sanity needs SANITY_PROJECT_ID");
  const qs = new URLSearchParams({ query: groq });
  for (const [key, value] of Object.entries(params))
    qs.set(`$${key}`, JSON.stringify(value));
  // not "apicdn": right after a publish the CDN can still answer with the old data, which would then stay cached for a day
  const res = await fetch(
    `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?${qs}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      next: cache,
    },
  );
  if (!res.ok) throw new Error(`Sanity query failed (${res.status})`);
  return (await res.json()).result;
}

/** A model's CDN address → the same file through this site (see the rewrite in next.config.mjs). */
const FILES = `https://cdn.sanity.io/files/${projectId}/${dataset}/`;
const viaSite = (url) =>
  url?.startsWith(FILES) ? `/sanity-models/${url.slice(FILES.length)}` : url;
/** Same for the try-on cut-out: the necklace fitting reads its pixels, which needs a picture from our own address. */
const IMAGES = `https://cdn.sanity.io/images/${projectId}/${dataset}/`;
const imageViaSite = (url) =>
  url?.startsWith(IMAGES) ? `/sanity-images/${url.slice(IMAGES.length)}` : url;

export const sanitySource = {
  // the round on show, and the ids of the workshops / products that are not part of it
  async round() {
    const r = await query(
      `{
      "startDate": *[_id == "aboutExhibition"][0].startDate,
      "roundYear": *[_id == "aboutExhibition"][0].roundYear,
      "endDate": *[_id == "aboutExhibition"][0].endDate,
      "startups": *[_type == "startup" && ${NOT_DRAFT}]{ _id, rounds, "inExhibition": inExhibition != false && craft->showOnSite != false && craft->status == "published", "craft": craft->slug.current },
      "products": *[_type == "product" && inExhibition == false]._id }`,
      {},
      tagged("round"),
    );
    const { year, hidden } = pickRound(r.startups, r.startDate, r.roundYear);
    return {
      year,
      hidden: [...hidden, ...r.products],
      startDate: r.startDate,
      endDate: r.endDate,
      roundYear: r.roundYear,
    };
  },
  async list() {
    return (await query(LIST, {}, tagged("craft-list"))) ?? []; // already sorted by the "order" number set in the Studio
  },
  async get(slug) {
    return (await query(ONE, { slug }, tagged(`craft:${slug}`))) ?? null;
  },
  /** The slug of the craft one workshop belongs to. */
  async craftOfStartup(id) {
    return query(
      `*[_type == "startup" && _id == $id && ${NOT_DRAFT}][0].craft->slug.current`,
      { id },
      tagged(`startup:${id}`),
    );
  },
  async getProduct(id) {
    const product = await query(
      PRODUCT,
      { id },
      tagged(`product:${id}`, "product-info"),
    ); // "product-info": workshop and craft names shown in the pop-up
    return product
      ? {
          ...product,
          model: viaSite(product.model),
          arModel: viaSite(product.arModel),
          // the AR viewer of the phone downloads the file itself, so it gets Sanity's own public address (no hop through this site)
          arUrl: product.arModel ?? product.model,
          tryOnImage: imageViaSite(product.tryOnImage),
        }
      : null;
  },
};
