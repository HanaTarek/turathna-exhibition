// PLACE AT: src/data/crafts/rugs.js  (NEW FILE – replaces src/config/rugs.js)
/**
 * Everything the rug-making page (/hraf/rugs) shows, in one place.
 * Edit TEXT, ADD or REORDER items here – no component needs to change. This file is what a CMS document replaces later:
 * the shape is described in src/lib/crafts/normalize.js.
 *
 * Bilingual text is an object `{ ar, en }`; the page picks the one for the current language.
 * Interface labels ("Play", "Order this piece", …) are NOT here: they live in i18n/translations.js → `craft`.
 *
 * Files (the /images, /videos and /models folders are cached "immutable":
 * when you REPLACE a file, give it a new name, e.g. report-1-v2.mp4):
 *   public/videos/rugs/…     clips   (H.264 mp4, ≤ 720 p, faststart)
 *   public/images/rugs/…     product photos (4:3 or 1:1 webp, ~1000 px) + the QR codes
 *   public/models/rugs/…     3D models (.glb, NOT Draco-compressed, ideally < 5 MB)
 *
 * Anything left `null` falls back gracefully: no photo → a generated woven pattern, no model → no 3D button,
 * no clip → a polite "video not available" message. A section with nothing in it (no videos, no startups, …) is simply not shown.
 */
export const rugs = {
  slug: "rugs",
  status: "published",
  order: 1,

  /** hub card */
  label: { ar: "السجاد", en: "Rugs" },
  teaser: { ar: "السجاد والمنسوجات اليدوية", en: "Rugs & Handwoven Textiles" },
  cardImage: "/images/crafts/rugs-v2.webp",
  cardVideo: "/videos/crafts/rugs-v2.mp4",

  /** page heading */
  title: { ar: "صناعة السجاد", en: "Rug Making" },
  copy: {
    tag: { ar: "من النول إلى بيتك", en: "From the loom to your home" },
    videosAria: {
      ar: "فيديوهات عن صناعة السجاد",
      en: "Videos about rug-making",
    },
    guideTitle: {
      ar: "اكتشف حرفة صناعة السجاد",
      en: "Discover the craft of rug-making",
    },
    guideSub: {
      ar: "حكاية تبدأ بخيط، وتكتمل قطعةً تحمل ذاكرة المكان.",
      en: "A story that begins with a thread and ends as a piece that holds the memory of a place.",
    },
    kindsTitle: {
      ar: "نوعان من السجاد اليدوي",
      en: "Two kinds of handmade rug",
    },
    startupsTitle: {
      ar: "ورشتان تنسجان اليوم",
      en: "Two workshops weaving today",
    },
    startupsSub: {
      ar: "كلتاهما تعمل في السجاد، ولكلٍّ منهما أسلوبها.",
      en: "Both work with rugs, and each has its own style.",
    },
    compareTitle: {
      ar: "كيف تختلف الورشتان؟",
      en: "How do the two workshops differ?",
    },
    productsTitle: { ar: "قطع من الورشتين", en: "Pieces from both workshops" },
    productsSub: {
      ar: "المس أي قطعة لتراها بالتفصيل.",
      en: "Touch any piece to see it in detail.",
    },
  },

  /* ---------------------------------------------------------------- 1 · video slideshow */
  /**
   * Slides, in order. `kind`: "report" (about the craft in Egypt) | "startup" (from inside a workshop).
   * `message` is the sentence shown under the title when the clip is not playing.
   * `art` is the seed of the woven placeholder shown until you add a `poster` image.
   */
  videos: [
    {
      id: "report-1",
      kind: "report",
      src: "/videos/rugs/report-1-abr/master.m3u8",
      poster: "/images/rugs/report-1-v2.webp",
      art: 1,
      title: { ar: "حكاية السجاد اليدوي", en: "The story of the handmade rug" },
      message: {
        ar: "كيف تتحول خيوط الصوف إلى نقوش تحكي تراثنا؟",
        en: "How do strands of wool turn into patterns that tell our heritage?",
      },
    },
    {
      id: "report-2",
      kind: "report",
      src: "/videos/rugs/report-2-abr/master.m3u8",
      poster: "/images/rugs/report-2-v2.webp",
      art: 4,
      title: {
        ar: "تعريف بصناعة السجاد في مصر",
        en: "An introduction to rug-making in Egypt",
      },
      message: {
        ar: "تقرير يأخذك إلى قلب الورش المصرية حيث يُنسج السجاد بالأيدي.",
        en: "A report from inside the Egyptian workshops where rugs are still woven by hand.",
      },
    },
    {
      id: "startup-tashuqat",
      kind: "startup",
      src: "/videos/rugs/taashuqat-abr/master.m3u8",
      poster: "/images/rugs/tashuqat-v2.webp",
      art: 2,
      title: { ar: "من داخل ورشة تعاشقات", en: "Inside the Tashuqat workshop" },
      message: {
        ar: "لوحات ووسائد منسوجة تحكي مشاهد الحي والسوق.",
        en: "Woven pictures and cushions that tell scenes from the neighbourhood and the market.",
      },
    },
    {
      id: "startup-carpet-talent",
      kind: "startup",
      src: "/videos/rugs/carpet-talent-abr/master.m3u8",
      poster: "/images/rugs/carpet-talent-v2.webp",
      art: 3,
      title: {
        ar: "من داخل ورشة كاربت تالنت",
        en: "Inside the Carpet Talent workshop",
      },
      message: {
        ar: "سجاد يدوي وترميم يحافظ على النقوش التراثية.",
        en: "Handmade carpets and restoration that keep the traditional patterns alive.",
      },
    },
  ],

  /* ---------------------------------------------------------------- 2 · informative section */
  /** Stages are a real sequence → the page numbers them. Leave a list empty to hide it (all three empty = no section). */
  guide: {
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
        name: { ar: "الصوف", en: "Wool" },
        text: {
          ar: "خيوط الوبر والنقوش؛ دافئ ويتحمل الاستعمال.",
          en: "The yarn for pile and pattern: warm and hard-wearing.",
        },
      },
      {
        name: { ar: "القطن", en: "Cotton" },
        text: {
          ar: "يُستخدم غالبًا للخيوط الطولية لأنه ثابت وقوي.",
          en: "Often used for the lengthwise threads because it is stable and strong.",
        },
      },
      {
        name: { ar: "الحرير", en: "Silk" },
        text: {
          ar: "يمنح لمعانًا وتفاصيل دقيقة في القطع الفاخرة.",
          en: "Adds sheen and fine detail to luxury pieces.",
        },
      },
    ],
    tools: [
      {
        name: { ar: "النول", en: "Loom" },
        text: {
          ar: "إطار يشدّ الخيوط الطولية ليُنسج عليها السجاد.",
          en: "The frame that holds the lengthwise threads taut while the rug is woven.",
        },
      },
      {
        name: { ar: "المشط", en: "Comb" },
        text: {
          ar: "يدكّ الخيوط لتتراصّ بإحكام.",
          en: "Packs each row of yarn down so the weave stays tight.",
        },
      },
      {
        name: { ar: "الإبر", en: "Needles" },
        text: {
          ar: "تُمرّر الخيوط وتشكّل الزخارف الدقيقة.",
          en: "Pass the yarn through and shape the finest details of the pattern.",
        },
      },
      {
        name: { ar: "المقص", en: "Scissors" },
        text: {
          ar: "يسوّي الوبر ويقصّ الزوائد.",
          en: "Level the pile and trim the loose ends.",
        },
      },
    ],
    stages: [
      {
        name: { ar: "تصميم النقوش", en: "Designing the pattern" },
        text: {
          ar: "يُرسم النقش على الورق أولًا، وتُحدَّد ألوانه.",
          en: "The pattern is drawn on paper first and its colours are chosen.",
        },
      },
      {
        name: {
          ar: "تجهيز الخيوط وصباغتها",
          en: "Preparing and dyeing the yarn",
        },
        text: {
          ar: "تُغزل الخيوط وتُصبغ بالألوان المطلوبة.",
          en: "The yarn is spun and dyed in the colours the design needs.",
        },
      },
      {
        name: { ar: "تركيب الخيوط الطولية", en: "Setting up the loom" },
        text: {
          ar: "تُشدّ الخيوط الطولية على النول استعدادًا للنسج.",
          en: "The lengthwise threads are stretched on the loom, ready to weave.",
        },
      },
      {
        name: { ar: "النسج", en: "Weaving" },
        text: {
          ar: "تُنسج الخيوط الملونة صفًّا بعد صف حتى يكتمل النقش.",
          en: "Coloured yarn is woven row by row until the pattern is complete.",
        },
      },
      {
        name: { ar: "القص والتشطيب", en: "Trimming and finishing" },
        text: {
          ar: "يُقصّ الزائد وتُسوّى الأطراف فتصير السجادة جاهزة.",
          en: "Loose ends are cut and the edges finished, and the rug is ready.",
        },
      },
    ],
  },

  /* ---------------------------------------------------------------- 3 · the startups */
  /**
   * `videoId` → one of the `videos` above (the card plays that clip).
   * `qr` is a real QR code of the Instagram page (regenerate it if the link changes).
   * `mark` is the letter in the round badge until you add a `logo` image.
   * TODO: check the Arabic spellings of both names and the Instagram handles.
   */
  startups: [
    {
      id: "tashuqat",
      name: { ar: "تعاشقات", en: "Tashuqat" },
      mark: { ar: "ت", en: "T" },
      logo: "/images/rugs/tashuqat-logo-v2.webp",
      handle: "tashuqattextiles",
      url: "https://www.instagram.com/tashuqattextiles/",
      qr: "/images/rugs/tashuqattextiles_qr-v2.webp",
      videoId: "startup-tashuqat",
      about: {
        ar: "علامة من الجيزة تنسج لوحات ووسائد تحكي مشاهد من الحي والسوق والتراث المصري.",
        en: "A Giza brand that weaves pictures and cushions telling scenes from the neighbourhood, the market and Egypt’s heritage.",
      },
      makes: {
        ar: ["لوحات منسوجة", "وسائد"],
        en: ["Woven pictures", "Cushions"],
      },
      compare: {
        makes: { ar: "لوحات منسوجة ووسائد", en: "Woven pictures and cushions" },
        style: {
          ar: "مشاهد من الحي والسوق والتراث",
          en: "Scenes from the neighbourhood, market and heritage",
        },
        bestFor: {
          ar: "تزيين الجدران وأركان الجلوس",
          en: "Walls and seating corners",
        },
      },
    },
    {
      id: "carpet-talent",
      name: { ar: "كاربت تالنت", en: "Carpet Talent" },
      mark: { ar: "ك", en: "C" },
      logo: "/images/rugs/carpets-talent-logo-v2.webp",
      handle: "carpet_talent_",
      url: "https://www.instagram.com/carpet_talent_/",
      qr: "/images/rugs/carpet_talent__qr-v2.webp",
      videoId: "startup-carpet-talent",
      about: {
        ar: "ورشة تعمل في السجاد اليدوي وترميمه، وتحافظ على النقوش التراثية بكل أشكالها.",
        en: "A workshop that makes handmade carpets and restores them, keeping traditional patterns alive in all their forms.",
      },
      makes: {
        ar: ["سجاد يدوي", "ترميم السجاد"],
        en: ["Handmade carpets", "Carpet restoration"],
      },
      compare: {
        makes: {
          ar: "سجاد يدوي وترميم القديم منه",
          en: "Handmade carpets and restoration of old ones",
        },
        style: {
          ar: "نقوش تراثية بأشكالها المختلفة",
          en: "Traditional patterns in all their forms",
        },
        bestFor: {
          ar: "الأرضيات، وإحياء سجادة قديمة",
          en: "Floors, and bringing an old rug back to life",
        },
      },
    },
  ],

  /* ---------------------------------------------------------------- 4 · pieces to browse */
  /**
   * SAMPLE pieces – replace names, text and sizes with the real ones.
   * `image`  → photo path (null = generated woven pattern, seeded by `art`)
   * `model`  → .glb path (null = no 3D button)
   * `startup` must match a startups id above.
   */
  products: [
    {
      id: "tq-market",
      startup: "tashuqat",
      art: 7,
      image: "/images/rugs/products/p4.webp",
      model: null,
      name: {
        ar: "انعكاسات النيل في قرية نوبية",
        en: "Nile Reflections in a Nubian village",
      },
      desc: {
        ar: "لوحةٌ مُطرزةٌ يدوياً تُجسّد روح الحياة الهادئة في قرية نوبية. تُصوّر هذه اللوحة رحلةً عبر معالمها المعمارية الملونة المميزة.",
        en: "A soulful, hand-stitched portrait capturing the serene rhythm of life in a Nubian village. This piece depicts a journey through the iconic colorful architecture.",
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
      image: "/images/rugs/products/p5.webp",
      model: null,
      name: { ar: "الرابط الأبدي: حصان", en: "Eternal Bond :Horse" },
      desc: {
        ar: "لوحة رقيقة مطرزة يدوياً تصور فرساً ومهرها على حافة الماء. تجسد هذه اللوحة لحظة هادئة من الحماية الأمومية والرقة، على خلفية أفق ذهبي.",
        en: "A tender, hand-stitched portrayal of a mare and her foal at the water’s edge. This piece captures a quiet moment of maternal protection and grace, set against a golden horizon. ",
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
      image: "/images/rugs/products/p6.webp",
      model: null,
      name: {
        ar: "نسيج عتيق مطرز يدويًا - مشهد غابة مع طائر التدرج",
        en: "Vintage Hand-Stitched Tapestry – Woodland Scene with Pheasant",
      },
      desc: {
        ar: "نسيج مطرز يدويًا يصور مشهدًا غابيًا هادئًا بأشجار ونهر وطائر فزان في المقدمة. ألوان ترابية غنية وإطار أزرق مزخرف يكملان المظهر الكلاسيكي.",
        en: "A hand-stitched tapestry showing a peaceful woodland scene with trees, a river, and a pheasant in the foreground. Rich earthy colors and a blue decorative border complete the classic look.",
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
      image: "/images/rugs/products/p1.webp",
      model: null,
      name: {
        ar: "قشقاي يدوي ايراني قديم الوان نباتيه رائعه",
        en: "Old Iranian Qashqai, vegetable colours",
      },
      desc: {
        ar: "قشقاي يدوي بنقوش هندسية تراثية بألوان دافئة، يناسب غرف المعيشة.",
        en: "Old Iranian Qashqai with traditional geometric patterns in warm colours, suited to living rooms.",
      },
      specs: {
        material: { ar: "صوف", en: "Wool" },
        size: { ar: "١٦٠ × ٢٣٠ سم", en: "160 × 230 cm" },
        technique: { ar: "قشقاي", en: "Old Iranian Qashqai" },
      },
    },
    {
      id: "ct-restored",
      startup: "carpet-talent",
      art: 11,
      image: "/images/rugs/products/p2.webp",
      model: null,
      name: {
        ar: "نايين يدوي ايراني صوف على حرير ",
        en: "Nien Iranian wool silk",
      },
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
      image: "/images/rugs/products/p3.webp",
      model: null,
      name: {
        ar: "قوقازي يدوي روسي ",
        en: "Caucasian hand-made",
      },
      desc: {
        ar: "قوقازي يدوي روسي الوان مفرحه في غاية الجمال ",
        en: "Caucasian, the colours are happy in the end of the wonderful",
      },
      specs: {
        material: { ar: "صوف", en: "Wool" },
        size: { ar: "٨٠ × ٣٠٠ سم", en: "80 × 300 cm" },
        technique: { ar: "نسج يدوي", en: "Hand-woven" },
      },
    },
  ],
};
