/** Round wording for the makers page and the workshops section. Years are passed in, never typed here. */
export const yearText = (year, lang) => new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG", { useGrouping: false }).format(year);

export const ROUND_TEXT = {
  ar: {
    hall: { ended: (y) => `اختُتمت دورة ${y}`, next: (y) => `ترقّبوا قريبًا الإعلان عن دورة ${y}`, live: (y) => `دورة ${y} منعقدة الآن`, soon: (y, left) => `متبقي ${left} على افتتاح دورة ${y}` },
    makers: (y) => `المشاركون في تراثنا ${y}`,
    past: (y, n) => `اختُتمت دورة ${y}، وسنعلن قريبًا عن المشاركين في دورة ${n}`,
    live: "الدورة منعقدة الآن",
    soon: (left) => `متبقي ${left} على انطلاق الدورة`,
    waiting: (y, left) => `سنعلن قريبًا عن المشاركين في دورة ${y}` + (left ? ` · متبقي ${left}` : ""),
    workshops: (craft, y, n) =>
      `${n === 1 ? `ورشة ${craft} المشاركة` : n === 2 ? `ورشتا ${craft} المشاركتان` : `ورش ${craft} المشاركة`} في تراثنا ${y}`,
    pieces: (n) => (n === 1 ? "قطع من الورشة" : n === 2 ? "قطع من الورشتين" : "قطع من الورش"),
    compare: (n) => (n === 2 ? "كيف تختلف الورشتان؟" : "كيف تختلف الورش؟"),
    none: {
      soon: (y) => `سنعلن قريبًا عن ورش هذه الحرفة المشاركة في دورة ${y}`,
      live: (y) => `لا توجد ورش مشاركة من هذه الحرفة في دورة ${y}`,
      past: (y) => `لم تشارك ورش من هذه الحرفة في دورة ${y}`,
    },
  },
  en: {
    hall: { ended: (y) => `The ${y} round has ended`, next: (y) => `The ${y} round will be announced soon`, live: (y) => `The ${y} round is open now`, soon: (y, left) => `The ${y} round opens in ${left}` },
    makers: (y) => `Makers of Turathna ${y}`,
    past: (y, n) => `The ${y} round has ended. Participants for ${n} will be announced soon`,
    live: "The round is on now",
    soon: (left) => `${left} until the round opens`,
    waiting: (y, left) => `Participants for ${y} will be announced soon` + (left ? ` · ${left} to go` : ""),
    workshops: (craft, y, n) => `${craft} ${n === 1 ? "workshop" : "workshops"} at Turathna ${y}`,
    pieces: (n) => (n === 1 ? "Pieces from the workshop" : n === 2 ? "Pieces from both workshops" : "Pieces from the workshops"),
    compare: (n) => (n === 2 ? "How do the two workshops differ?" : "How do the workshops differ?"),
    none: {
      soon: (y) => `Workshops from this craft for ${y} will be announced soon`,
      live: (y) => `No workshops from this craft are taking part in ${y}`,
      past: (y) => `No workshops from this craft took part in ${y}`,
    },
  },
};
