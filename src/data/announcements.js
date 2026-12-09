/**
 * Announcements for the static source (CRAFTS_SOURCE=static, the default). With Sanity, edit them in the Studio instead
 * and this list is ignored.
 *
 * Leave the list empty and no banner is shown. Same shape the Studio documents produce:
 *   { id, badge?, title, details?, image?, startsAt?, endsAt? }   (all text is { ar, en })
 *
 * Example (remove the comment marks to try it; the photo goes in /public/images/):
 *
 *   {
 *     id: "winter-exhibition",
 *     badge: { ar: "معرض", en: "Exhibition" },
 *     title: { ar: "معرض تراثنا للحرف", en: "Turathna Crafts Exhibition" },
 *     details: { ar: "٢٠–٢٥ ديسمبر · قاعة النيل", en: "20–25 December · Nile Hall" },
 *     image: "/images/announcement.webp",
 *     startsAt: "2026-12-15T00:00:00Z",
 *     endsAt: "2026-12-26T00:00:00Z",
 *   },
 */
export const STATIC_ANNOUNCEMENTS = [];
