// Fills ONLY the empty fields of "About the exhibition". Also repairs lists that have blank or missing cards.
// Run inside the studio folder:  npx sanity exec fill-about.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const seed = {
  _id: "aboutExhibition",
  _type: "aboutExhibition",
  edition: {
    _type: "localeString",
    ar: "الدورة الثامنة · ٢٠٢٦",
    en: "8th edition · 2026",
  },
  title: {
    _type: "localeString",
    ar: "عن معرض تراثنا",
    en: "About Turathna",
  },
  slogan: {
    _type: "localeString",
    ar: "«أصل الحكاية»",
    en: "“The Origin of the Story”",
  },
  lead: {
    _type: "localeText",
    ar: "ملتقى سنوي يجمع الحرفيين والفنانين والمبدعين ورواد الأعمال من كل المحافظات تحت سقف واحد، ويفتح لهم أبوابًا مباشرة للبيع والتعاقد والتصدير. ينظمه جهاز تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر برعاية رئيس الجمهورية.",
    en: "An annual gathering that brings craftspeople, artists and entrepreneurs from every governorate under one roof, with direct doors to selling, contracting and exporting. Organised by the Micro, Small and Medium Enterprises Development Agency (MSMEDA) under the patronage of the President of Egypt.",
  },
  dates: {
    _type: "localeString",
    ar: "١٧ – ٢٤ أكتوبر ٢٠٢٦",
    en: "17 – 24 October 2026",
  },
  startDate: "2026-10-17",
  endDate: "2026-10-24",
  venue: {
    _type: "localeString",
    ar: "مركز مصر للمعارض الدولية · التجمع الخامس",
    en: "Egypt International Exhibition Center · New Cairo",
  },
  stats: [
    {
      _type: "aboutStat",
      _key: "k001",
      value: 8,
      label: {
        _type: "localeString",
        ar: "دورات سنوية متتالية",
        en: "consecutive annual editions",
      },
    },
    {
      _type: "aboutStat",
      _key: "k002",
      value: 1000,
      prefix: "+",
      label: {
        _type: "localeString",
        ar: "عارض وحرفي من كل المحافظات",
        en: "exhibitors and craftspeople",
      },
    },
    {
      _type: "aboutStat",
      _key: "k003",
      value: 32,
      label: {
        _type: "localeString",
        ar: "قطاعًا حرفيًا وتراثيًا",
        en: "craft and heritage sectors",
      },
    },
    {
      _type: "aboutStat",
      _key: "k004",
      value: 70,
      suffix: "%",
      label: {
        _type: "localeString",
        ar: "من المعروضات تقدّمها السيدات والفتيات",
        en: "of the products made by women and girls",
      },
    },
  ],
  missionEyebrow: {
    _type: "localeString",
    ar: "رسالتنا",
    en: "Our mission",
  },
  missionTitle: {
    _type: "localeString",
    ar: "لماذا نقيم تراثنا؟",
    en: "Why Turathna?",
  },
  missionLead: {
    _type: "localeString",
    ar: "أربع غايات تقف خلف كل دورة.",
    en: "Four goals behind every edition.",
  },
  missionItems: [
    {
      _type: "aboutIconCard",
      _key: "k005",
      icon: "women",
      title: {
        _type: "localeString",
        ar: "دعم المرأة وتمكينها",
        en: "Empowering women",
      },
      text: {
        _type: "localeText",
        ar: "تمثّل منتجات السيدات والفتيات نحو ٧٠٪ من المعروضات، مع اهتمام خاص بسيدات المحافظات الحدودية مثل حلايب وشلاتين وسيناء والوادي الجديد.",
        en: "Products made and run by women and girls are about 70% of the exhibits, with special care for women from border governorates such as Halayeb and Shalateen, Sinai and the New Valley.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k006",
      icon: "heritage",
      title: {
        _type: "localeString",
        ar: "حفظ الهوية والتراث",
        en: "Keeping heritage alive",
      },
      text: {
        _type: "localeText",
        ar: "حماية الحرف العريقة من الاندثار، كالسجاد اليدوي والفخار والخزف والتلّي والزجاج المنفوخ، وتوريثها للأجيال القادمة.",
        en: "Protecting historic crafts from disappearing, from handmade carpets and pottery to ceramics, tally and blown glass, and handing them to the next generation.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k007",
      icon: "growth",
      title: {
        _type: "localeString",
        ar: "تمكين اقتصادي حقيقي",
        en: "Real economic empowerment",
      },
      text: {
        _type: "localeText",
        ar: "منافذ تسويق مباشرة لأصحاب المشروعات الصغيرة ومتناهية الصغر، ليتحوّل الإتقان إلى دخل مستدام.",
        en: "Direct sales channels for small and micro business owners, so skill becomes a lasting income.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k008",
      icon: "export",
      title: {
        _type: "localeString",
        ar: "التصدير والتحول الرقمي",
        en: "Export and digital reach",
      },
      text: {
        _type: "localeText",
        ar: "تأهيل الحرفيين للبيع عبر منصات التجارة الإلكترونية، تمهيدًا للوصول إلى الأسواق الخارجية والشركات الكبرى.",
        en: "Preparing craftspeople to sell on e-commerce platforms, on the way to international markets and major buyers.",
      },
    },
  ],
  participationEyebrow: {
    _type: "localeString",
    ar: "دورة ٢٠٢٦",
    en: "2026 edition",
  },
  participationTitle: {
    _type: "localeString",
    ar: "من شارك في المعرض؟",
    en: "Who took part?",
  },
  participationLead: {
    _type: "localeString",
    ar: "أكثر من ألف مشروع من مختلف المحافظات: أفراد وجمعيات أهلية وجهات حكومية ودول.",
    en: "More than a thousand projects from across Egypt: individuals, NGOs, government bodies and countries.",
  },
  participationShares: [
    {
      _type: "aboutShare",
      _key: "k009",
      percent: 45,
      label: {
        _type: "localeString",
        ar: "أفراد",
        en: "Individuals",
      },
    },
    {
      _type: "aboutShare",
      _key: "k010",
      percent: 39,
      label: {
        _type: "localeString",
        ar: "جمعيات أهلية",
        en: "NGOs",
      },
      detail: {
        _type: "localeString",
        ar: "٦٠ جمعية",
        en: "60 associations",
      },
    },
    {
      _type: "aboutShare",
      _key: "k011",
      percent: 13,
      label: {
        _type: "localeString",
        ar: "وزارات وجهات",
        en: "Ministries and bodies",
      },
      detail: {
        _type: "localeString",
        ar: "٢٠ جهة",
        en: "20 bodies",
      },
    },
    {
      _type: "aboutShare",
      _key: "k012",
      percent: 3,
      label: {
        _type: "localeString",
        ar: "دول مشاركة",
        en: "Countries",
      },
    },
  ],
  participationRings: [
    {
      _type: "aboutRing",
      _key: "k013",
      percent: 70,
      label: {
        _type: "localeString",
        ar: "من إنتاج السيدات والفتيات",
        en: "made by women and girls",
      },
    },
    {
      _type: "aboutRing",
      _key: "k014",
      percent: 30,
      label: {
        _type: "localeString",
        ar: "أصحاب مشروعات جدد",
        en: "new business owners",
      },
    },
    {
      _type: "aboutRing",
      _key: "k015",
      percent: 10,
      label: {
        _type: "localeString",
        ar: "من المحافظات الحدودية",
        en: "from border governorates",
      },
    },
    {
      _type: "aboutRing",
      _key: "k016",
      percent: 7,
      label: {
        _type: "localeString",
        ar: "من ذوي الهمم",
        en: "people with disabilities",
      },
    },
  ],
  guestsEyebrow: {
    _type: "localeString",
    ar: "ضيوف المعرض",
    en: "Our guests",
  },
  guestsTitle: {
    _type: "localeString",
    ar: "أجنحة من الأشقاء والأصدقاء",
    en: "Pavilions from friends and neighbours",
  },
  guests: [
    {
      _type: "aboutGuest",
      _key: "k017",
      name: {
        _type: "localeString",
        ar: "المملكة المغربية",
        en: "Kingdom of Morocco",
      },
      note: {
        _type: "localeString",
        ar: "مشغولات خشب العرعار والزي المغربي التقليدي",
        en: "Thuya-wood pieces and traditional Moroccan dress",
      },
      badge: {
        _type: "localeString",
        ar: "ضيف الشرف",
        en: "Guest of honour",
      },
    },
    {
      _type: "aboutGuest",
      _key: "k018",
      name: {
        _type: "localeString",
        ar: "الإمارات العربية المتحدة",
        en: "United Arab Emirates",
      },
      note: {
        _type: "localeString",
        ar: "مشاركتها السادسة على التوالي",
        en: "Sixth year in a row",
      },
    },
    {
      _type: "aboutGuest",
      _key: "k019",
      name: {
        _type: "localeString",
        ar: "الجزائر",
        en: "Algeria",
      },
      note: {
        _type: "localeString",
        ar: "«كل قطعة تحكي قصة من الجزائر»",
        en: "“Every piece tells a story from Algeria”",
      },
    },
    {
      _type: "aboutGuest",
      _key: "k020",
      name: {
        _type: "localeString",
        ar: "تركيا",
        en: "Türkiye",
      },
      note: {
        _type: "localeString",
        ar: "حرف وفنون تعكس عراقة التراث التركي",
        en: "Crafts and arts that show Turkish heritage",
      },
      badge: {
        _type: "localeString",
        ar: "لأول مرة",
        en: "First time",
      },
    },
  ],
  servicesEyebrow: {
    _type: "localeString",
    ar: "أكثر من معرض",
    en: "More than a showcase",
  },
  servicesTitle: {
    _type: "localeString",
    ar: "مركز تراثنا للتنمية",
    en: "Turathna Development Center",
  },
  servicesLead: {
    _type: "localeString",
    ar: "جناح الجهاز الذي يرافق صاحب المشروع من التشخيص حتى العقد.",
    en: "The agency’s pavilion, walking each business owner from diagnosis to contract.",
  },
  services: [
    {
      _type: "aboutIconCard",
      _key: "k021",
      icon: "growth",
      title: {
        _type: "localeString",
        ar: "عيادة تنمية الأعمال",
        en: "Business Development Clinic",
      },
      text: {
        _type: "localeText",
        ar: "تشخيص وضع المشروع وتحديد فجوات النمو وفرصه.",
        en: "Diagnoses the business and finds its gaps and chances to grow.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k022",
      icon: "design",
      title: {
        _type: "localeString",
        ar: "عيادة التسويق وتطوير المنتج",
        en: "Marketing and Product Clinic",
      },
      text: {
        _type: "localeText",
        ar: "الارتقاء بالعلامة التجارية وأساليب التغليف.",
        en: "Strengthens the brand and the packaging.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k023",
      icon: "digital",
      title: {
        _type: "localeString",
        ar: "مركز التحول الرقمي",
        en: "Digital Transformation Center",
      },
      text: {
        _type: "localeText",
        ar: "تقييم الجاهزية التكنولوجية، مع استوديو تصوير احترافي لمحتوى المتاجر الإلكترونية.",
        en: "Assesses technology readiness, with a photo studio for online-shop content.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k024",
      icon: "export",
      title: {
        _type: "localeString",
        ar: "عيادة الجاهزية التصديرية",
        en: "Export Readiness Clinic",
      },
      text: {
        _type: "localeText",
        ar: "تأهيل المنتجات للانضمام إلى مسارات التصدير الدولية.",
        en: "Prepares products to join international export routes.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k025",
      icon: "community",
      title: {
        _type: "localeString",
        ar: "نادي أعمال تراثنا",
        en: "Turathna Business Club",
      },
      text: {
        _type: "localeText",
        ar: "لقاءات بين العارضين والمشترين والموزعين والسلاسل التجارية.",
        en: "Meetings between exhibitors, buyers, distributors and retail chains.",
      },
    },
    {
      _type: "aboutIconCard",
      _key: "k026",
      icon: "network",
      title: {
        _type: "localeString",
        ar: "منصة التشبيك الذكي",
        en: "Smart Networking Platform",
      },
      text: {
        _type: "localeText",
        ar: "تيسير التعاقد والتوريد مع مختلف الجهات.",
        en: "Makes contracting and supply easier with different organisations.",
      },
    },
  ],
  craftsEyebrow: {
    _type: "localeString",
    ar: "ماذا ستجد؟",
    en: "What you will find",
  },
  craftsTitle: {
    _type: "localeString",
    ar: "حرف ومنتجات من كل أنحاء مصر",
    en: "Crafts and products from all over Egypt",
  },
  craftTags: {
    _type: "localeStringList",
    ar: [
      "السجاد اليدوي",
      "الفخار والخزف",
      "التلّي",
      "الزجاج المنفوخ",
      "المنسوجات والأزياء",
      "الكليم والكوشنز",
      "الصدف والحلفا",
      "الخشب والجلود",
      "الشموع",
      "زيت الزيتون",
      "العسل",
      "التمور",
    ],
    en: [
      "Handmade carpets",
      "Pottery and ceramics",
      "Tally",
      "Blown glass",
      "Textiles and fashion",
      "Kilims and cushions",
      "Mother-of-pearl and halfa",
      "Wood and leather",
      "Candles",
      "Olive oil",
      "Honey",
      "Dates",
    ],
  },
  visitEyebrow: {
    _type: "localeString",
    ar: "خطّط لزيارتك",
    en: "Plan your visit",
  },
  visitTitle: {
    _type: "localeString",
    ar: "نلقاك في التجمع الخامس",
    en: "See you in New Cairo",
  },
  visitRows: [
    {
      _type: "aboutRow",
      _key: "k027",
      label: {
        _type: "localeString",
        ar: "التاريخ",
        en: "Dates",
      },
      value: {
        _type: "localeString",
        ar: "١٧ – ٢٤ أكتوبر ٢٠٢٦",
        en: "17 – 24 October 2026",
      },
    },
    {
      _type: "aboutRow",
      _key: "k028",
      label: {
        _type: "localeString",
        ar: "المكان",
        en: "Venue",
      },
      value: {
        _type: "localeString",
        ar: "مركز مصر للمعارض الدولية، التجمع الخامس",
        en: "Egypt International Exhibition Center, New Cairo",
      },
    },
    {
      _type: "aboutRow",
      _key: "k029",
      label: {
        _type: "localeString",
        ar: "المواعيد",
        en: "Hours",
      },
      value: {
        _type: "localeString",
        ar: "يوميًا من ١١ صباحًا حتى ١٠ مساءً",
        en: "Daily, 11 am to 10 pm",
      },
    },
    {
      _type: "aboutRow",
      _key: "k030",
      label: {
        _type: "localeString",
        ar: "الدخول",
        en: "Entry",
      },
      value: {
        _type: "localeString",
        ar: "مجاني",
        en: "Free",
      },
    },
  ],
  source: {
    _type: "localeString",
    ar: "المصدر: الهيئة العامة للاستعلامات، تغطية افتتاح الدورة الثامنة لمعرض «تراثنا ٢٠٢٦».",
    en: "Source: State Information Service, coverage of the opening of the 8th Turathna 2026.",
  },
};

const client = getCliClient({ apiVersion: "2025-01-01" }).withConfig({
  perspective: "raw",
});

// empty = nothing but _type / _key inside
const isEmpty = (v) =>
  v === undefined ||
  v === null ||
  v === "" ||
  (typeof v === "object" &&
    Object.entries(v).every(([k, x]) => k.startsWith("_") || isEmpty(x)));

// a list with a blank card, or with fewer cards than the file, is replaced as a whole
const isBroken = (current, full) =>
  Array.isArray(full) &&
  Array.isArray(current) &&
  (current.length < full.length ||
    current.some((card) => isEmpty(card?.title ?? card?.label ?? card?.name)));

const doc =
  (await client.getDocument("drafts.aboutExhibition")) ||
  (await client.getDocument("aboutExhibition"));

if (!doc) {
  await client.create({ ...seed, _id: "drafts.aboutExhibition" });
  console.log("Created a new draft with all the text.");
} else {
  const missing = Object.fromEntries(
    Object.entries(seed).filter(
      ([k, v]) =>
        !k.startsWith("_") && (isEmpty(doc[k]) || isBroken(doc[k], v)),
    ),
  );
  const names = Object.keys(missing);
  if (names.length) await client.patch(doc._id).set(missing).commit();
  console.log(
    `Filled ${names.length} fields in ${doc._id}: ${names.join(", ")}`,
  );
}
