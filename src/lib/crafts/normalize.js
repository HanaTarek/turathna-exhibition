// PLACE AT: src/lib/crafts/normalize.js  (NEW FILE)
/**
 * The ONE place that decides what a craft looks like to the page.
 * Every source (static file today, Sanity later) hands its raw document to `normalizeCraft`, which returns a plain,
 * JSON-serialisable object with every field present (empty arrays, `null`s, `{ ar, en }` text) – or `null` if the
 * document is unusable (no valid slug, no title). The components never have to check for "is this field here?".
 *
 * The shape (all text is `{ ar, en }`):
 *   slug, status ("published" | "coming-soon"), order, label (hub card name), title (page heading), teaser, cardImage,
 *   copy      – page headings (see defaults.js for the keys)
 *   videos    – [{ id, kind: "report"|"startup", src, fallback, poster, art, title, message }]
 *   guide     – { about: { lead, local, kinds:[{ id, art, image, name, text }] } | null, materials:[{name,text}], tools:[…], stages:[…] }
 *   startups  – [{ id, name, mark, logo, handle, url, qr, videoId, about, makes:{ar:[],en:[]}, compare:{makes,style,bestFor}|null }]
 *   products  – [{ id, startup (a startups id or null), art, image, hasModel, hasTryOn, name }]   ← CARD fields only
 *
 * The full product (desc, specs, 3D file, workshop contact) is NOT part of a craft. It is fetched one at a time by
 * `getProduct(id)` and cleaned up by `normalizeProduct` below.
 */
import { DEFAULT_COPY } from "./defaults";
import { resolveTryOn } from "../tryon/types";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const warn = (msg) => {
  if (process.env.NODE_ENV !== "production") console.warn(`[crafts] ${msg}`);
};
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

/** `{ ar, en }` with both sides always strings: a missing side falls back to the other, a bare string serves both. */
export function loc(value) {
  if (typeof value === "string") return { ar: value, en: value };
  const ar = typeof value?.ar === "string" ? value.ar : "";
  const en = typeof value?.en === "string" ? value.en : "";
  return { ar: ar || en, en: en || ar };
}
const isEmpty = (l) => !l.ar && !l.en;

/** `{ ar: [..], en: [..] }` of strings, same fallback rule as `loc`. */
function locList(value) {
  const clean = (v) => list(v).filter((s) => typeof s === "string" && s);
  const ar = clean(value?.ar);
  const en = clean(value?.en);
  return { ar: ar.length ? ar : en, en: en.length ? en : ar };
}

/** `{ name, text }` entries (materials, tools, stages); entries without a name are dropped. */
const entries = (v) =>
  list(v)
    .map((it) => ({ name: loc(it?.name), text: loc(it?.text) }))
    .filter((it) => !isEmpty(it.name));

export function normalizeStartup(s) {
  const name = loc(s.name);
  const mark = loc(s.mark);
  const compare = s.compare
    ? {
        makes: loc(s.compare.makes),
        style: loc(s.compare.style),
        bestFor: loc(s.compare.bestFor),
      }
    : null;
  return {
    id: s.id.trim(),
    name,
    mark: isEmpty(mark)
      ? { ar: [...name.ar][0] ?? "", en: [...name.en][0] ?? "" }
      : mark,
    logo: str(s.logo),
    handle: str(s.handle),
    url: str(s.url),
    qr: str(s.qr),
    videoId: str(s.videoId),
    about: loc(s.about),
    makes: locList(s.makes),
    compare:
      compare && Object.values(compare).some((l) => !isEmpty(l))
        ? compare
        : null,
  };
}

/** Real width of the try-on cut-out in cm. Anything that is not a believable size (empty, text, 0, 500) becomes null. */
function widthCm(v) {
  const n = Number(v);
  return n >= 3 && n <= 80 ? n : null; // NaN compares false: null
}

/**
 * One product in full, for its own route. Raw shape: the product fields plus `startup` (a startup document or null)
 * and `craft` ({ slug, label, title }). Returns null when it is unusable.
 */
export function normalizeProduct(raw) {
  const id = str(raw?.id);
  const slug = str(raw?.craft?.slug);
  if (!id || !slug || !SLUG.test(slug)) return null;
  const label = loc(raw.craft.label);
  const title = loc(raw.craft.title);
  return {
    id,
    art: num(raw.art, 0),
    image: str(raw.image),
    poster: str(raw.poster) ?? str(raw.image),
    model: str(raw.model),
    arModel: str(raw.arModel), // optional second .glb: the carpet lying flat, used only for the phone AR
    arUrl: str(raw.arUrl), // direct public address of the AR file (Sanity CDN); the phone's AR viewer downloads it itself
    arPlacement: ["floor", "wall", "both"].includes(raw.arPlacement)
      ? raw.arPlacement
      : null, // null / "auto": decided from the files (ProductDetails)
    tryOn: str(raw.tryOn), // null = work it out (lib/tryon/types.js)
    tryOnImage: str(raw.tryOnImage),
    tryOnWidthCm: widthCm(raw.tryOnWidthCm),
    tryOnLengthCm: Number(raw.tryOnLengthCm) || null,
    tryOnFaces: str(raw.tryOnFaces),
    name: loc(raw.name),
    desc: loc(raw.desc),
    specs: {
      material: loc(raw.specs?.material),
      size: loc(raw.specs?.size),
      technique: loc(raw.specs?.technique),
    },
    startup: str(raw.startup?.id) ? normalizeStartup(raw.startup) : null,
    craft: { slug, label: isEmpty(label) ? title : label },
  };
}

export function normalizeCraft(raw) {
  if (!raw || typeof raw !== "object") return null;

  const slug = str(raw.slug);
  if (!slug || !SLUG.test(slug)) {
    warn(
      `skipped a craft with an invalid slug: ${JSON.stringify(raw.slug)} (use lowercase letters, digits and hyphens)`,
    );
    return null;
  }
  const title0 = loc(raw.title);
  const label0 = loc(raw.label);
  const title = isEmpty(title0) ? label0 : title0;
  const label = isEmpty(label0) ? title0 : label0;
  if (isEmpty(title)) {
    warn(`skipped craft "${slug}": it has neither a title nor a label`);
    return null;
  }

  const copy = {};
  for (const [key, fallback] of Object.entries(DEFAULT_COPY)) {
    const v = loc(raw.copy?.[key]);
    copy[key] = isEmpty(v) ? fallback : v;
  }

  const videos = list(raw.videos).map((v, i) => ({
    id: str(v?.id) ?? `${slug}-video-${i + 1}`,
    kind: v?.kind === "startup" ? "startup" : "report",
    src: str(v?.src),
    fallback: str(v?.fallback), // plain mp4 used if the HLS stream cannot be played
    poster: str(v?.poster),
    art: num(v?.art, i),
    title: loc(v?.title),
    message: loc(v?.message),
  }));

  const g = raw.guide ?? {};
  const about = {
    lead: loc(g.about?.lead),
    local: loc(g.about?.local),
    kinds: list(g.about?.kinds)
      .map((k, i) => ({
        id: str(k?.id) ?? `kind-${i + 1}`,
        art: num(k?.art, i),
        name: loc(k?.name),
        text: loc(k?.text),
        image: str(k?.image),
      }))
      .filter((k) => !isEmpty(k.name)),
  };
  const guide = {
    about:
      !isEmpty(about.lead) || !isEmpty(about.local) || about.kinds.length
        ? about
        : null,
    materials: entries(g.materials),
    tools: entries(g.tools),
    stages: entries(g.stages),
  };

  const startups = list(raw.startups)
    .filter((s) => str(s?.id))
    .map(normalizeStartup);
  const startupIds = new Set(startups.map((s) => s.id));

  const products = list(raw.products)
    .filter((p) => str(p?.id))
    .map((p) => {
      const startup = str(p.startup);
      if (startup && !startupIds.has(startup))
        warn(
          `craft "${slug}": product "${p.id}" points at unknown startup "${startup}"`,
        );
      // card fields only: everything listed here is sent to the browser for EVERY product on the craft page
      // Furniture and objects are tried with AR from their 3D file, like carpets (same rule as ProductDetails)
      const kind = resolveTryOn({
        tryOn: str(p.tryOn),
        tryOnImage: "yes",
        name: loc(p.name),
        craft: { slug },
      })?.kind;
      const arItem =
        Boolean(p.hasModel || str(p.model)) &&
        (str(p.tryOn) === "item" || (!str(p.tryOn) && !kind));
      return {
        id: p.id.trim(),
        startup: startup && startupIds.has(startup) ? startup : null,
        art: num(p.art, 0),
        image: str(p.image),
        hasModel: Boolean(p.hasModel ?? str(p.model)),
        // the card's "Try on" badge: the same rule the product's own page uses (lib/tryon/types.js), so the badge never
        // promises a try-on that the page cannot open
        floorTry: kind === "floor" && !(p.hasModel || str(p.model)), // only a carpet with just a picture is phone-only
        hasTryOn:
          arItem ||
          Boolean(
            resolveTryOn({
              tryOn: str(p.tryOn),
              tryOnImage: p.hasTryOnImage || str(p.tryOnImage) ? "yes" : null,
              model: p.hasModel || str(p.model) ? "yes" : null, // a rug is tried on from its 3D model, or from a try-on image; never from the normal photo
              name: loc(p.name),
              craft: { slug },
            }),
          ),
        name: loc(p.name),
      };
    });

  return {
    slug,
    status: raw.status === "coming-soon" ? "coming-soon" : "published",
    order: num(raw.order, 1000),
    label,
    title,
    teaser: loc(raw.teaser),
    cardImage: str(raw.cardImage),
    cardVideo: str(raw.cardVideo), // ← add
    copy,
    videos,
    guide,
    startups,
    products,
  };
}

/** What the /hraf hub needs for one card. `href` is null for a craft that is not published yet ("Coming soon"). */
export function toSummary(craft) {
  const published = craft.status === "published";
  return {
    slug: craft.slug,
    href: published ? `/hraf/${craft.slug}` : null,
    comingSoon: !published,
    order: craft.order,
    label: craft.label,
    teaser: craft.teaser,
    cardImage: craft.cardImage,
    cardVideo: craft.cardVideo,
  };
}
