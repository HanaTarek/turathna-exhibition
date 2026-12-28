/** Webhook payload → the cache tags to clear, or null when it can't be told (then everything is refreshed). */
export function tagsFor(body) {
  const { type, id, crafts, roundChanged } = body ?? {};
  const slugs = [
    ...new Set((Array.isArray(crafts) ? crafts : []).filter(Boolean)),
  ];
  const craftTags = slugs.map((slug) => `craft:${slug}`);
  const round = roundChanged ? ["round"] : []; // "round" is used by every page

  if (type === "announcement") return ["announcements"];
  if (type === "aboutExhibition") return ["about", ...round];
  if (!id) return null;
  if (type === "craft")
    return slugs.length
      ? ["craft-list", "product-info", ...craftTags, ...round]
      : null;
  if (type === "startup")
    return [`startup:${id}`, "product-info", ...craftTags, ...round];
  if (type === "product") return [`product:${id}`, ...craftTags, ...round];
  return null;
}
