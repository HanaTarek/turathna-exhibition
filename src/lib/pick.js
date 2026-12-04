// PLACE AT: src/lib/pick.js  (NEW FILE)
/**
 * Pick the right language from a `{ ar, en }` object.
 * A missing language falls back to Arabic; a plain string is returned as it is.
 * (This used to live in config/rugs.js.)
 */
export const pick = (value, lang) => (value && typeof value === "object" ? (value[lang] ?? value.ar) : value);
