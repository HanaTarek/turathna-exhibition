/**
 * “About the exhibition” for the static source (CRAFTS_SOURCE=static, the default) AND the fallback when the Studio has no
 * published “About the exhibition” document yet. With Sanity, edit it in the Studio instead and this file is ignored.
 *
 * Same shape the Studio document produces (see lib/about.js). Every text is { ar, en }. A section with an empty list is
 * simply not drawn. Source of the figures: State Information Service, opening of the 8th Turathna (17 Oct 2026).
 */
const L = (ar, en) => ({ ar, en });

export const STATIC_ABOUT = {
  edition: L("الدورة الثامنة · ٢٠٢٦", "8th edition · 2026"),
  title: L("عن معرض تراثنا", "About Turathna"),
  slogan: L("«أصل الحكاية»", "“The Origin of the Story”"),
  lead: L(
    "ملتقى سنوي يجمع الحرفيين والفنانين والمبدعين ورواد الأعمال من كل المحافظات تحت سقف واحد، ويفتح لهم أبوابًا مباشرة للبيع والتعاقد والتصدير. ينظمه جهاز تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر برعاية رئيس الجمهورية.",
    "An annual gathering that brings craftspeople, artists and entrepreneurs from every governorate under one roof, with direct doors to selling, contracting and exporting. Organised by the Micro, Small and Medium Enterprises Development Agency (MSMEDA) under the patronage of the President of Egypt.",
  ),
  dates: L("١٧ – ٢٤ أكتوبر ٢٠٢٦", "17 – 24 October 2026"),
  startDate: "2026-10-17",
  endDate: "2026-10-24",
  venue: L("مركز مصر للمعارض الدولية · التجمع الخامس", "Egypt International Exhibition Center · New Cairo"),
  heroImage: null,

  stats: [
    { value: 8, label: L("دورات سنوية متتالية", "consecutive annual editions") },
    { value: 1000, prefix: "+", label: L("عارض وحرفي من كل المحافظات", "exhibitors and craftspeople") },
    { value: 32, label: L("قطاعًا حرفيًا وتراثيًا", "craft and heritage sectors") },
    { value: 70, suffix: "%", label: L("من المعروضات تقدّمها السيدات والفتيات", "of the products made by women and girls") },
  ],

  mission: {
    eyebrow: L("رسالتنا", "Our mission"),
    title: L("لماذا نقيم تراثنا؟", "Why Turathna?"),
    lead: L("أربع غايات تقف خلف كل دورة.", "Four goals behind every edition."),
    items: [
      {
        icon: "women",
        title: L("دعم المرأة وتمكينها", "Empowering women"),
        text: L(
          "تمثّل منتجات السيدات والفتيات نحو ٧٠٪ من المعروضات، مع اهتمام خاص بسيدات المحافظات الحدودية مثل حلايب وشلاتين وسيناء والوادي الجديد.",
          "Products made and run by women and girls are about 70% of the exhibits, with special care for women from border governorates such as Halayeb and Shalateen, Sinai and the New Valley.",
        ),
      },
      {
        icon: "heritage",
        title: L("حفظ الهوية والتراث", "Keeping heritage alive"),
        text: L(
          "حماية الحرف العريقة من الاندثار، كالسجاد اليدوي والفخار والخزف والتلّي والزجاج المنفوخ، وتوريثها للأجيال القادمة.",
          "Protecting historic crafts from disappearing, from handmade carpets and pottery to ceramics, tally and blown glass, and handing them to the next generation.",
        ),
      },
      {
        icon: "growth",
        title: L("تمكين اقتصادي حقيقي", "Real economic empowerment"),
        text: L(
          "منافذ تسويق مباشرة لأصحاب المشروعات الصغيرة ومتناهية الصغر، ليتحوّل الإتقان إلى دخل مستدام.",
          "Direct sales channels for small and micro business owners, so skill becomes a lasting income.",
        ),
      },
      {
        icon: "export",
        title: L("التصدير والتحول الرقمي", "Export and digital reach"),
        text: L(
          "تأهيل الحرفيين للبيع عبر منصات التجارة الإلكترونية، تمهيدًا للوصول إلى الأسواق الخارجية والشركات الكبرى.",
          "Preparing craftspeople to sell on e-commerce platforms, on the way to international markets and major buyers.",
        ),
      },
    ],
  },

  participation: {
    eyebrow: L("دورة ٢٠٢٦", "2026 edition"),
    title: L("من شارك في المعرض؟", "Who took part?"),
    lead: L(
      "أكثر من ألف مشروع من مختلف المحافظات: أفراد وجمعيات أهلية وجهات حكومية ودول.",
      "More than a thousand projects from across Egypt: individuals, NGOs, government bodies and countries.",
    ),
    shares: [
      { percent: 45, label: L("أفراد", "Individuals") },
      { percent: 39, label: L("جمعيات أهلية", "NGOs"), detail: L("٦٠ جمعية", "60 associations") },
      { percent: 13, label: L("وزارات وجهات", "Ministries and bodies"), detail: L("٢٠ جهة", "20 bodies") },
      { percent: 3, label: L("دول مشاركة", "Countries") },
    ],
    rings: [
      { percent: 70, label: L("من إنتاج السيدات والفتيات", "made by women and girls") },
      { percent: 30, label: L("أصحاب مشروعات جدد", "new business owners") },
      { percent: 10, label: L("من المحافظات الحدودية", "from border governorates") },
      { percent: 7, label: L("من ذوي الهمم", "people with disabilities") },
    ],
  },

  guests: {
    eyebrow: L("ضيوف المعرض", "Our guests"),
    title: L("أجنحة من الأشقاء والأصدقاء", "Pavilions from friends and neighbours"),
    items: [
      { badge: L("ضيف الشرف", "Guest of honour"), name: L("المملكة المغربية", "Kingdom of Morocco"), note: L("مشغولات خشب العرعار والزي المغربي التقليدي", "Thuya-wood pieces and traditional Moroccan dress") },
      { name: L("الإمارات العربية المتحدة", "United Arab Emirates"), note: L("مشاركتها السادسة على التوالي", "Sixth year in a row") },
      { name: L("الجزائر", "Algeria"), note: L("«كل قطعة تحكي قصة من الجزائر»", "“Every piece tells a story from Algeria”") },
      { badge: L("لأول مرة", "First time"), name: L("تركيا", "Türkiye"), note: L("حرف وفنون تعكس عراقة التراث التركي", "Crafts and arts that show Turkish heritage") },
    ],
  },

  services: {
    eyebrow: L("أكثر من معرض", "More than a showcase"),
    title: L("مركز تراثنا للتنمية", "Turathna Development Center"),
    lead: L(
      "جناح الجهاز الذي يرافق صاحب المشروع من التشخيص حتى العقد.",
      "The agency’s pavilion, walking each business owner from diagnosis to contract.",
    ),
    items: [
      { icon: "growth", title: L("عيادة تنمية الأعمال", "Business Development Clinic"), text: L("تشخيص وضع المشروع وتحديد فجوات النمو وفرصه.", "Diagnoses the business and finds its gaps and chances to grow.") },
      { icon: "design", title: L("عيادة التسويق وتطوير المنتج", "Marketing and Product Clinic"), text: L("الارتقاء بالعلامة التجارية وأساليب التغليف.", "Strengthens the brand and the packaging.") },
      { icon: "digital", title: L("مركز التحول الرقمي", "Digital Transformation Center"), text: L("تقييم الجاهزية التكنولوجية، مع استوديو تصوير احترافي لمحتوى المتاجر الإلكترونية.", "Assesses technology readiness, with a photo studio for online-shop content.") },
      { icon: "export", title: L("عيادة الجاهزية التصديرية", "Export Readiness Clinic"), text: L("تأهيل المنتجات للانضمام إلى مسارات التصدير الدولية.", "Prepares products to join international export routes.") },
      { icon: "community", title: L("نادي أعمال تراثنا", "Turathna Business Club"), text: L("لقاءات بين العارضين والمشترين والموزعين والسلاسل التجارية.", "Meetings between exhibitors, buyers, distributors and retail chains.") },
      { icon: "network", title: L("منصة التشبيك الذكي", "Smart Networking Platform"), text: L("تيسير التعاقد والتوريد مع مختلف الجهات.", "Makes contracting and supply easier with different organisations.") },
    ],
  },

  crafts: {
    eyebrow: L("ماذا ستجد؟", "What you will find"),
    title: L("حرف ومنتجات من كل أنحاء مصر", "Crafts and products from all over Egypt"),
    tags: {
      ar: ["السجاد اليدوي", "الفخار والخزف", "التلّي", "الزجاج المنفوخ", "المنسوجات والأزياء", "الكليم والكوشنز", "الصدف والحلفا", "الخشب والجلود", "الشموع", "زيت الزيتون", "العسل", "التمور"],
      en: ["Handmade carpets", "Pottery and ceramics", "Tally", "Blown glass", "Textiles and fashion", "Kilims and cushions", "Mother-of-pearl and halfa", "Wood and leather", "Candles", "Olive oil", "Honey", "Dates"],
    },
    gallery: [], // photos are added in the Studio: { image: "https://…", caption: { ar, en } }
  },

  visit: {
    eyebrow: L("خطّط لزيارتك", "Plan your visit"),
    title: L("نلقاك في التجمع الخامس", "See you in New Cairo"),
    lead: L("", ""),
    rows: [
      { label: L("التاريخ", "Dates"), value: L("١٧ – ٢٤ أكتوبر ٢٠٢٦", "17 – 24 October 2026") },
      { label: L("المكان", "Venue"), value: L("مركز مصر للمعارض الدولية، التجمع الخامس", "Egypt International Exhibition Center, New Cairo") },
      { label: L("المواعيد", "Hours"), value: L("يوميًا من ١١ صباحًا حتى ١٠ مساءً", "Daily, 11 am to 10 pm") },
      { label: L("الدخول", "Entry"), value: L("مجاني", "Free") },
    ],
    qrUrl: "",
    qrCaption: L("", ""),
  },

  source: L(
    "المصدر: الهيئة العامة للاستعلامات، تغطية افتتاح الدورة الثامنة لمعرض «تراثنا ٢٠٢٦».",
    "Source: State Information Service, coverage of the opening of the 8th Turathna 2026.",
  ),
};
