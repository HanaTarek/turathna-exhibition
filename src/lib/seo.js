/** Small helpers for search engines. */
export const SITE_URL = "https://turathna.org";

/** First non-empty text, on one line, cut to the length Google usually shows. */
export function describe(...texts) {
  const text = (texts.find((t) => t?.trim()) ?? "").replace(/\s+/g, " ").trim();
  return text.length > 160 ? `${text.slice(0, 157).trim()}…` : text;
}
