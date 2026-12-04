// PLACE AT: src/config/rugs.js  (NEW FILE)
/**
 * Everything the rug-making page (/hraf/rugs) shows, in one place.
 * Edit TEXT, ADD or REORDER items here – no component needs to change.
 *
 * Bilingual text is an object `{ ar, en }`; the page picks the one for the current language.
 * Interface labels ("Play", "Order this piece", …) are NOT here: they live in i18n/translations.js → `rugs`.
 *
 * Files (the /images, /videos and /models folders are cached "immutable":
 * when you REPLACE a file, give it a new name, e.g. report-1-v2.mp4):
 *   public/videos/rugs/…     clips   (H.264 mp4, ≤ 720 p, faststart – see README notes)
 *   public/images/rugs/…     product photos (4:3 or 1:1 webp, ~1000 px) + the QR codes
 *   public/models/rugs/…     3D models (.glb, NOT Draco-compressed, ideally < 5 MB)
 *
 * Anything left `null` falls back gracefully: no photo → a generated woven pattern, no model → no 3D button,
 * no clip → a polite "video not available" message.
 */

/** Pick the right language from a `{ ar, en }` object (falls back to Arabic, then to the raw value). */
export const pick = (value, lang) => (value && typeof value === "object" ? (value[lang] ?? value.ar) : value);

/* ------------------------------------------------------------------ 1 · video slideshow */
/**
 * Slides, in order. `kind`: "report" (about the craft in Egypt) | "startup" (from inside a workshop).
 * `message` is the sentence shown under the title when the clip is not playing.
 * `art` is the seed of the woven placeholder shown until you add a `poster` image.
 */
export const RUG_VIDEOS = [
  {
    id: "report-1",
    kind: "report",
    src: "/videos/rugs/report-1.mp4",
    poster: null,
    art: 1,
    title: { ar: "تعريف بصناعة السجاد في مصر", en: "An introduction to rug-making in Egypt" },
    message: {
      ar: "تقرير يأخذك إلى قلب الورش المصرية حيث يُنسج السجاد بالأيدي.",
      en: "A report from inside the Egyptian workshops where rugs are still woven by hand.",
    },
  },
  {
    id: "report-2",
    kind: "report",
    src: "/videos/rugs/report-2.mp4",
    poster: "/images/rugs/report-2.png",
    art: 4,
    title: { ar: "حكاية السجاد اليدوي", en: "The story of the handmade rug" },
    message: {
      ar: "كيف تتحول خيوط الصوف إلى نقوش تحكي تراثنا؟",
      en: "How do strands of wool turn into patterns that tell our heritage?",
    },
  },
  {
    id: "startup-tashuqat",
    kind: "startup",
    src: "/videos/rugs/tashuqat.mp4",
    poster: null,
    art: 2,
    title: { ar: "من داخل ورشة تماشقات", en: "Inside the Tashuqat workshop" },
    message: {
      ar: "لوحات ووسائد منسوجة تحكي مشاهد الحي والسوق.",
      en: "Woven pictures and cushions that tell scenes from the neighbourhood and the market.",
    },
  },
  {
    id: "startup-carpet-talent",
    kind: "startup",
    src: "/videos/rugs/carpet-talent.mp4",
    poster: null,
    art: 3,
    title: { ar: "من داخل ورشة كاربت تالنت", en: "Inside the Carpet Talent workshop" },
    message: {
      ar: "سجاد يدوي وترميم يحافظ على النقوش التراثية.",
      en: "Handmade carpets and restoration that keep the traditional patterns alive.",
    },
  },
];

/* ------------------------------------------------------------------ 2 · informative section */
export const GUIDE = {
  about: {
    lead: {
      ar: "تعد صناعة السجاد من الحرف التراثية العريقة التي تعتمد على نسج الخيوط بألوان ونقوش متنوعة لإنتاج قطع فنية تعكس جمال الأصالة والإبداع.",
      en: "Rug-making is one of the oldest heritage crafts: threads of many colours are woven into patterns that turn a floor covering into a work of art.",
    },
    local: {
      ar: "وما زالت الورش اليدوية تعمل في أنحاء مصر، ومنها أخميم بسوهاج والحرانية بالجيزة.",
      en: "Hand-weaving workshops are still at work across Egypt, including Akhmim in Sohag and Harraniya in Giza.",
    },
    kinds: [
      {
        id: "kilim",
        art: 5,
        name: { ar: "الكليم", en: "Kilim" },
        text: {
          ar: "نسيج مسطح بلا وبر؛ تتشكل النقوش من تشابك الخيوط الطولية والعرضية.",
          en: "A flat weave with no pile: the pattern comes from interlacing the lengthwise and crosswise threads.",
        },
      },
      {
        id: "pile",
        art: 6,
        name: { ar: "السجاد ذو الوبر", en: "Pile rug" },
        text: {
          ar: "تُعقد خيوط الوبر على الخيوط الطولية صفًّا بعد صف، ثم يُسوّى سطحها بالمقص.",
          en: "Tufts of yarn are knotted onto the lengthwise threads row by row, then trimmed level with scissors.",
        },
      },
    ],
  },
  materials: [
    {
      ar: { name: "الصوف", text: "خيوط الوبر والنقوش؛ دافئ ويتحمل الاستعمال." },
      en: { name: "Wool", text: "The yarn for pile and pattern: warm and hard-wearing." },
    },
    {
      ar: { name: "القطن", text: "يُستخدم غالبًا للخيوط الطولية لأنه ثابت وقوي." },
      en: { name: "Cotton", text: "Often used for the lengthwise threads because it is stable and strong." },
    },
    {
      ar: { name: "الحرير", text: "يمنح لمعانًا وتفاصيل دقيقة في القطع الفاخرة." },
      en: { name: "Silk", text: "Adds sheen and fine detail to luxury pieces." },
    },
  ],
  tools: [
    {
      ar: { name: "النول", text: "إطار يشدّ الخيوط الطولية ليُنسج عليها السجاد." },
      en: { name: "Loom", text: "The frame that holds the lengthwise threads taut while the rug is woven." },
    },
    {
      ar: { name: "المشط", text: "يدكّ الخيوط لتتراصّ بإحكام." },
      en: { name: "Comb", text: "Packs each row of yarn down so the weave stays tight." },
    },
    {
      ar: { name: "الإبر", text: "تُمرّر الخيوط وتشكّل الزخارف الدقيقة." },
      en: { name: "Needles", text: "Pass the yarn through and shape the finest details of the pattern." },
    },
    {
      ar: { name: "المقص", text: "يسوّي الوبر ويقصّ الزوائد." },
      en: { name: "Scissors", text: "Level the pile and trim the loose ends." },
    },
  ],
  /** Stages are a real sequence → the page numbers them. */
  stages: [
    {
      ar: { name: "تصميم النقوش", text: "يُرسم النقش على الورق أولًا، وتُحدَّد ألوانه." },
      en: { name: "Designing the pattern", text: "The pattern is drawn on paper first and its colours are chosen." },
    },
    {
      ar: { name: "تجهيز الخيوط وصباغتها", text: "تُغزل الخيوط وتُصبغ بالألوان المطلوبة." },
      en: { name: "Preparing and dyeing the yarn", text: "The yarn is spun and dyed in the colours the design needs." },
    },
    {
      ar: { name: "تركيب الخيوط الطولية", text: "تُشدّ الخيوط الطولية على النول استعدادًا للنسج." },
      en: { name: "Setting up the loom", text: "The lengthwise threads are stretched on the loom, ready to weave." },
    },
    {
      ar: { name: "النسج", text: "تُنسج الخيوط الملونة صفًّا بعد صف حتى يكتمل النقش." },
      en: { name: "Weaving", text: "Coloured yarn is woven row by row until the pattern is complete." },
    },
    {
      ar: { name: "القص والتشطيب", text: "يُقصّ الزائد وتُسوّى الأطراف فتصير السجادة جاهزة." },
      en: { name: "Trimming and finishing", text: "Loose ends are cut and the edges finished, and the rug is ready." },
    },
  ],
};

/* ------------------------------------------------------------------ 3 · the two startups */
/**
 * `videoId` → one of RUG_VIDEOS (the card plays that clip).
 * `qr` is a real QR code of the Instagram page (regenerate it if the link changes).
 * `mark` is the letter in the round badge until you add a `logo` image.
 * TODO: check the Arabic spellings of both names and the Instagram handles.
 */
export const STARTUPS = [
  {
    id: "tashuqat",
    name: { ar: "تماشقات", en: "Tashuqat" },
    mark: { ar: "ت", en: "T" },
    logo: null,
    handle: "tashuqattextiles",
    url: "https://www.instagram.com/tashuqattextiles/",
    qr: "/images/rugs/qr-tashuqat.svg",
    videoId: "startup-tashuqat",
    about: {
      ar: "علامة من الجيزة تنسج لوحات ووسائد تحكي مشاهد من الحي والسوق والتراث المصري.",
      en: "A Giza brand that weaves pictures and cushions telling scenes from the neighbourhood, the market and Egypt’s heritage.",
    },
    makes: { ar: ["لوحات منسوجة", "وسائد"], en: ["Woven pictures", "Cushions"] },
    compare: {
      makes: { ar: "لوحات منسوجة ووسائد", en: "Woven pictures and cushions" },
      style: { ar: "مشاهد من الحي والسوق والتراث", en: "Scenes from the neighbourhood, market and heritage" },
      bestFor: { ar: "تزيين الجدران وأركان الجلوس", en: "Walls and seating corners" },
    },
  },
  {
    id: "carpet-talent",
    name: { ar: "كاربت تالنت", en: "Carpet Talent" },
    mark: { ar: "ك", en: "C" },
    logo: null,
    handle: "carpet_talent_",
    url: "https://www.instagram.com/carpet_talent_/",
    qr: "/images/rugs/qr-carpet-talent.svg",
    videoId: "startup-carpet-talent",
    about: {
      ar: "ورشة تعمل في السجاد اليدوي وترميمه، وتحافظ على النقوش التراثية بكل أشكالها.",
      en: "A workshop that makes handmade carpets and restores them, keeping traditional patterns alive in all their forms.",
    },
    makes: { ar: ["سجاد يدوي", "ترميم السجاد"], en: ["Handmade carpets", "Carpet restoration"] },
    compare: {
      makes: { ar: "سجاد يدوي وترميم القديم منه", en: "Handmade carpets and restoration of old ones" },
      style: { ar: "نقوش تراثية بأشكالها المختلفة", en: "Traditional patterns in all their forms" },
      bestFor: { ar: "الأرضيات، وإحياء سجادة قديمة", en: "Floors, and bringing an old rug back to life" },
    },
  },
];

/* ------------------------------------------------------------------ 4 · pieces to browse */
/**
 * SAMPLE pieces – replace names, text and sizes with the real ones.
 * `image`  → photo path (null = generated woven pattern, seeded by `art`)
 * `model`  → .glb path (null = no 3D button)
 * `startup` must match a STARTUPS id.
 */
export const PRODUCTS = [
  {
    id: "tq-market",
    startup: "tashuqat",
    art: 7,
    image: null,
    model: null,
    name: { ar: "لوحة منسوجة: سوق الحي", en: "Woven picture: the neighbourhood market" },
    desc: {
      ar: "مشهد من سوق الحي منسوج بالخيوط الملونة، يصلح لتعليقه في الصالة أو المدخل.",
      en: "A neighbourhood market scene woven in coloured yarn, made to hang in a living room or hallway.",
    },
    specs: {
      material: { ar: "صوف وقطن", en: "Wool and cotton" },
      size: { ar: "٦٠ × ٨٠ سم", en: "60 × 80 cm" },
      technique: { ar: "نسج يدوي مسطح", en: "Hand flat-weave" },
    },
  },
  {
    id: "tq-cushion",
    startup: "tashuqat",
    art: 8,
    image: null,
    model: null,
    name: { ar: "وسادة بنقوش الحارة", en: "Alley-scene cushion" },
    desc: {
      ar: "وسادة منسوجة بمشهد من الحارة المصرية، تضيف حكاية إلى ركن الجلوس.",
      en: "A cushion woven with an Egyptian alley scene, adding a story to the seating corner.",
    },
    specs: {
      material: { ar: "صوف وقطن", en: "Wool and cotton" },
      size: { ar: "٤٥ × ٤٥ سم", en: "45 × 45 cm" },
      technique: { ar: "نسج يدوي", en: "Hand-woven" },
    },
  },
  {
    id: "tq-wall",
    startup: "tashuqat",
    art: 9,
    image: null,
    model: null,
    name: { ar: "قطعة جدارية: بيوت الحي", en: "Wall piece: the houses of the quarter" },
    desc: {
      ar: "بيوت ملونة متجاورة بأسلوب بسيط، تعطي الجدار روحًا دافئة.",
      en: "Colourful houses side by side in a simple style, giving a wall a warm character.",
    },
    specs: {
      material: { ar: "صوف", en: "Wool" },
      size: { ar: "٥٠ × ١٠٠ سم", en: "50 × 100 cm" },
      technique: { ar: "نسج يدوي مسطح", en: "Hand flat-weave" },
    },
  },
  {
    id: "ct-kilim",
    startup: "carpet-talent",
    art: 10,
    image: null,
    model: null,
    name: { ar: "كليم بنقوش هندسية", en: "Geometric-pattern kilim" },
    desc: {
      ar: "كليم يدوي بنقوش هندسية تراثية بألوان دافئة، يناسب غرف المعيشة.",
      en: "A handmade kilim with traditional geometric patterns in warm colours, suited to living rooms.",
    },
    specs: {
      material: { ar: "صوف", en: "Wool" },
      size: { ar: "١٦٠ × ٢٣٠ سم", en: "160 × 230 cm" },
      technique: { ar: "كليم منسوج يدويًا", en: "Hand-woven kilim" },
    },
  },
  {
    id: "ct-restored",
    startup: "carpet-talent",
    art: 11,
    image: null,
    model: null,
    name: { ar: "سجادة تراثية بعد الترميم", en: "Heritage rug, restored" },
    desc: {
      ar: "سجادة قديمة رُمّمت مع الحفاظ على نقوشها الأصلية.",
      en: "An old rug restored with its original patterns kept intact.",
    },
    specs: {
      material: { ar: "صوف وقطن", en: "Wool and cotton" },
      size: { ar: "١٢٠ × ١٨٠ سم", en: "120 × 180 cm" },
      technique: { ar: "ترميم يدوي", en: "Hand restoration" },
    },
  },
  {
    id: "ct-runner",
    startup: "carpet-talent",
    art: 12,
    image: null,
    model: null,
    name: { ar: "سجادة ممر بألوان دافئة", en: "Warm-toned runner" },
    desc: {
      ar: "سجادة طويلة تناسب الممرات والمداخل، بنقوش متكررة بألوان دافئة.",
      en: "A long rug for corridors and entrances, with a repeating pattern in warm tones.",
    },
    specs: {
      material: { ar: "صوف", en: "Wool" },
      size: { ar: "٨٠ × ٣٠٠ سم", en: "80 × 300 cm" },
      technique: { ar: "نسج يدوي", en: "Hand-woven" },
    },
  },
];
