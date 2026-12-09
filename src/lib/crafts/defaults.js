// PLACE AT: src/lib/crafts/defaults.js  (NEW FILE)
/**
 * Page headings a craft does not write for itself fall back to these, so a brand-new craft
 * (or a half-filled Sanity document) still renders with sensible, neutral headings.
 * An empty `{ ar: "", en: "" }` means "show nothing".
 * TODO: have a native Arabic speaker check the Arabic wording below.
 */
export const DEFAULT_COPY = {
  tag: { ar: "", en: "" },
  videosAria: { ar: "فيديوهات عن الحرفة", en: "Videos about this craft" },
  guideTitle: { ar: "اكتشف الحرفة", en: "Discover the craft" },
  guideSub: { ar: "", en: "" },
  kindsTitle: { ar: "أنواع الحرفة", en: "Kinds" },
  startupsTitle: { ar: "الورش العاملة اليوم", en: "Workshops working today" },
  startupsSub: { ar: "", en: "" },
  compareTitle: { ar: "كيف تختلف الورش؟", en: "How do the workshops differ?" },
  productsTitle: { ar: "قطع من الورش", en: "Pieces from the workshops" },
  productsSub: { ar: "المس أي قطعة لتراها بالتفصيل.", en: "Touch any piece to see it in detail." },
};
