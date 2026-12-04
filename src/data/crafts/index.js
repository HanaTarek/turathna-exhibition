import { rugs } from "./rugs";

const comingSoon = (slug, order, label, teaser, media = {}) => ({
  slug,
  status: "coming-soon",
  order,
  label,
  teaser,
  ...media, // { cardImage, cardVideo }
});

export const STATIC_CRAFTS = [
  rugs,
  comingSoon(
    "wood",
    2,
    { ar: "الخشب", en: "Wood" },
    { ar: "الخشب والصدف والجلود", en: "Wood, Mother-of-Pearl & Leather" },
    {
      cardImage: "/images/crafts/wood-v2.webp",
      cardVideo: "/videos/crafts/wood-v2.mp4",
    },
  ),
  comingSoon(
    "jewelry",
    3,
    { ar: "المجوهرات", en: "Jewelry" },
    { ar: "المجوهرات والحُلي", en: "Jewelry & Ornaments" },
    {
      cardImage: "/images/crafts/jewelry-v2.webp",
      cardVideo: "/videos/crafts/jewelry-v2.mp4",
    },
  ),
];
