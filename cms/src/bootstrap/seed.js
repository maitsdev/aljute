'use strict';

/**
 * First-boot seed (Arabic + English). Runs only when the Store Settings single type is empty,
 * so it never overwrites edited content. Disable with SEED_DATA=false.
 * Prices / surcharges are placeholders — adjust them in the admin panel.
 */
const p = (text) => ({ type: 'paragraph', children: [{ type: 'text', text }] });
const h = (text, level = 2) => ({ type: 'heading', level, children: [{ type: 'text', text }] });
const link = (label, url, variant = 'primary') => ({ label, url, variant, isExternal: false, openInNewTab: false });

const createLocalized = async (strapi, uid, ar, en, { publish = true } = {}) => {
  const doc = await strapi.documents(uid).create({ locale: 'ar', data: ar });
  if (en) await strapi.documents(uid).update({ documentId: doc.documentId, locale: 'en', data: en });
  if (publish) {
    await strapi.documents(uid).publish({ documentId: doc.documentId, locale: 'ar' });
    if (en) await strapi.documents(uid).publish({ documentId: doc.documentId, locale: 'en' });
  }
  return doc;
};

// ---------------------------------------------------------------- designer steps (from the reference customizer)
const GROUPS = [
  {
    key: 'collar', stepOrder: 1, selectionType: 'single', required: true,
    ar: { title: 'الياقة', description: 'اختر شكل ياقة الثوب' },
    en: { title: 'Collar', description: 'Choose your collar style' },
    options: [
      ['classic-royal', 'قلاب كلاسيك (ملكي)', 'Classic royal collar', 0, true],
      ['modern-open', 'قلاب مودرن (مفتوح)', 'Modern open collar', 0],
      ['french', 'قلاب فرنسي', 'French collar', 10],
      ['round', 'ياقة دائري', 'Round (band) collar', 0],
      ['square', 'ياقة مربع', 'Square collar', 0],
    ],
  },
  {
    key: 'placket', stepOrder: 2, selectionType: 'single', required: true,
    ar: { title: 'الصدر', description: 'تصميم فتحة الصدر والأزرار' },
    en: { title: 'Chest placket', description: 'Front opening and buttons' },
    options: [
      ['hidden-buttons', 'أزرار مخفية', 'Hidden buttons', 0, true],
      ['visible-buttons', 'أزرار ظاهرة', 'Visible buttons', 0],
      ['zipper', 'سحاب مخفي', 'Hidden zipper', 15],
    ],
  },
  {
    key: 'pocket', stepOrder: 3, selectionType: 'single', required: true,
    ar: { title: 'جيب الصدر', description: 'اختر شكل جيب الصدر' },
    en: { title: 'Chest pocket', description: 'Choose the chest pocket' },
    options: [
      ['classic', 'جيب كلاسيك', 'Classic pocket', 0, true],
      ['hidden', 'جيب مخفي', 'Hidden pocket', 0],
      ['none', 'بدون جيب', 'No pocket', 0],
    ],
  },
  {
    key: 'sleeve', stepOrder: 4, selectionType: 'single', required: true,
    ar: { title: 'شكل الكم', description: 'نهاية الكم' },
    en: { title: 'Sleeve', description: 'Sleeve and cuff style' },
    options: [
      ['plain', 'كم سادة', 'Plain sleeve', 0, true],
      ['cufflinks', 'كم كبك', 'Cufflink cuff', 15],
      ['round-cuff', 'كم دائري', 'Round cuff', 0],
      ['square-cuff', 'كم مربع', 'Square cuff', 0],
    ],
  },
  {
    key: 'sederi', stepOrder: 5, selectionType: 'single', required: false,
    ar: { title: 'إضافة سديري', description: 'أضف سديري مطابق للثوب' },
    en: { title: 'Add sederi', description: 'Add a matching sederi vest' },
    options: [
      ['none', 'بدون سديري', 'No sederi', 0, true],
      ['classic-sederi', 'سديري كلاسيك', 'Classic sederi', 120],
    ],
  },
  {
    key: 'notes', stepOrder: 6, selectionType: 'text', required: false,
    ar: { title: 'ملاحظاتك', description: 'أي تفاصيل إضافية تود إخبار الخياط بها' },
    en: { title: 'Your notes', description: 'Anything else the tailor should know' },
    options: [],
  },
];

const groupData = (g, lang) => ({
  key: g.key, stepOrder: g.stepOrder, selectionType: g.selectionType, required: g.required, isActive: true,
  title: g[lang].title, description: g[lang].description,
  options: g.options.map(([code, ar, en, priceDelta, isDefault]) => ({
    code, label: lang === 'ar' ? ar : en, priceDelta, isDefault: Boolean(isDefault),
  })),
});

module.exports = async (strapi) => {
  if (process.env.SEED_DATA === 'false') return;
  const existing = await strapi.documents('api::store-setting.store-setting').findFirst();
  if (existing) return;
  strapi.log.info('[seed] seeding initial Naseej Al Jute content…');

  await strapi.documents('api::store-setting.store-setting').create({ data: {} });

  // --- designer steps
  for (const g of GROUPS) {
    await createLocalized(strapi, 'api::customization-group.customization-group', groupData(g, 'ar'), groupData(g, 'en'), { publish: false });
  }

  // --- FAQs
  const faqs = [];
  const FAQ = [
    ['tailoring', 'كم يستغرق تفصيل الثوب؟', 'يستغرق التفصيل عادةً من 5 إلى 10 أيام عمل حسب الموسم ونوع القماش.',
      'How long does tailoring take?', 'Tailoring usually takes 5–10 working days depending on the season and fabric.'],
    ['tailoring', 'كيف أحفظ مقاساتي؟', 'أنشئ ملف المقاسات الرقمي من حسابك، أو احجز موعد قياس في المحل وسنحفظ مقاساتك لطلباتك القادمة.',
      'How do I save my measurements?', 'Create a digital measurement profile in your account, or book an in-store measurement and we will save it for future orders.'],
    ['fabrics', 'هل يمكنني اختيار قماش من علامة تجارية معينة؟', 'نعم، تصفح الأقمشة حسب العلامة التجارية ثم اضغط «صمم ثوبك» لتفصيل ثوبك من القماش الذي اخترته.',
      'Can I choose fabric from a specific brand?', 'Yes. Browse fabrics by brand, then press "Design your thobe" to have it tailored from that fabric.'],
    ['payments', 'ما هي طرق الدفع المتاحة؟', 'ندعم الدفع الإلكتروني الآمن عبر مدى وفيزا وماستركارد وApple Pay.',
      'Which payment methods do you accept?', 'We accept secure online payment with mada, Visa, Mastercard and Apple Pay.'],
    ['partners', 'كيف أنضم كمورد أقمشة أو محل خياطة؟', 'سجّل حساب «مورد أقمشة» أو «محل خياطة»، وسيراجع فريقنا طلبك وينشر صفحتك بعد الموافقة.',
      'How do I join as a fabric supplier or tailor shop?', 'Register a "Fabric supplier" or "Tailor shop" account; our team reviews it and publishes your page once approved.'],
  ];
  for (const [group, qa, aa, qe, ae] of FAQ) {
    faqs.push(await createLocalized(strapi, 'api::faq.faq', { group, question: qa, answer: aa }, { group, question: qe, answer: ae }));
  }
  const faqIds = faqs.map((f) => f.documentId);

  // --- services (main service applications)
  const SERVICES = [
    {
      slug: 'bespoke-tailoring', bookingType: 'online', sortOrder: 1, priceFrom: 150,
      ar: { title: 'التفصيل حسب الطلب', summary: 'ثوب يُفصّل على مقاسك تماماً بأيدي خياطين محترفين، بأحدث التقنيات ولمسة الحرفة الكلاسيكية.', cta: 'صمم ثوبك' },
      en: { title: 'Bespoke Tailoring', summary: 'A thobe cut precisely to your measurements by master tailors — modern technology with classic craftsmanship.', cta: 'Design your thobe' },
    },
    {
      slug: 'fabric-consultation', bookingType: 'appointment', sortOrder: 2,
      ar: { title: 'استشارة الأقمشة', summary: 'يساعدك خبراؤنا على اختيار القماش المناسب للموسم والمناسبة وميزانيتك.', cta: 'احجز استشارة' },
      en: { title: 'Fabric Consultation', summary: 'Our experts help you pick the right fabric for the season, the occasion and your budget.', cta: 'Book a consultation' },
    },
    {
      slug: 'digital-measurement-profile', bookingType: 'in_store', sortOrder: 3,
      ar: { title: 'ملف المقاسات الرقمي', summary: 'احفظ مقاساتك مرة واحدة واطلب ثيابك القادمة بضغطة زر، دون الحاجة لزيارة المحل.', cta: 'أنشئ ملف مقاساتك' },
      en: { title: 'Digital Measurement Profile', summary: 'Save your measurements once and reorder thobes in a click — no need to visit the shop again.', cta: 'Create your profile' },
    },
  ];
  const services = [];
  for (const s of SERVICES) {
    const common = { slug: s.slug, bookingType: s.bookingType, sortOrder: s.sortOrder, priceFrom: s.priceFrom ?? null, faqs: faqIds.slice(0, 2) };
    services.push(await createLocalized(strapi, 'api::service.service',
      { ...common, title: s.ar.title, summary: s.ar.summary, ctaLabel: s.ar.cta, description: [p(s.ar.summary)] },
      { ...common, title: s.en.title, summary: s.en.summary, ctaLabel: s.en.cta, description: [p(s.en.summary)] }));
  }

  // --- categories
  const CATS = [
    ['summer-thobes', 'thobe', 'summer', 'الثياب الصيفية', 'Summer Thobes', 'ثياب خفيفة بأقمشة قطنية وتيترون مريحة لصيف المدينة المنورة.', 'Light, breathable thobes made for Madinah summers.'],
    ['winter-thobes', 'thobe', 'winter', 'الثياب الشتوية', 'Winter Thobes', 'ثياب شتوية بأقمشة دافئة وثقيلة بألوان الموسم.', 'Warm, heavier-weight thobes in seasonal colours.'],
    ['saudi-thobes', 'thobe', null, 'ثوب سعودي', 'Saudi Thobes', 'الثوب السعودي الأصيل بياقة وأكمام كلاسيكية.', 'The authentic Saudi thobe with classic collar and cuffs.'],
    ['kuwaiti-thobes', 'thobe', null, 'ثوب كويتي', 'Kuwaiti Thobes', 'الثوب الكويتي بقصته المميزة وياقته الدائرية.', 'The Kuwaiti thobe with its distinctive cut and round collar.'],
    ['qatari-thobes', 'thobe', null, 'ثوب قطري', 'Qatari Thobes', 'الثوب القطري بياقته العالية وجيوبه الجانبية.', 'The Qatari thobe with its high collar and side pockets.'],
    ['emirati-thobes', 'thobe', null, 'ثوب إماراتي', 'Emirati Thobes', 'الكندورة الإماراتية بالطربوشة وبدون ياقة.', 'The Emirati kandura with tarboosha tassel and collarless neck.'],
    ['summer-fabrics', 'fabric', 'summer', 'أقمشة صيفية', 'Summer Fabrics', 'أقمشة خفيفة من أفضل العلامات العالمية.', 'Lightweight fabrics from leading international brands.'],
    ['winter-fabrics', 'fabric', 'winter', 'أقمشة شتوية', 'Winter Fabrics', 'أقمشة شتوية دافئة بألوان متعددة.', 'Warm winter fabrics in a range of colours.'],
  ];
  const cats = {};
  for (const [slug, categoryType, season, ar, en, dar, den] of CATS) {
    const sortOrder = Object.keys(cats).length;
    cats[slug] = await createLocalized(strapi, 'api::product-category.product-category',
      { slug, categoryType, season, name: ar, description: dar, isFeatured: categoryType === 'thobe', sortOrder },
      { slug, categoryType, season, name: en, description: den, isFeatured: categoryType === 'thobe', sortOrder });
  }

  // --- house fabric brand + starter fabrics (so the designer works out of the box)
  const brand = await createLocalized(strapi, 'api::fabric-brand.fabric-brand',
    { slug: 'naseej-al-jute', name: 'نسيج الجوت', tagline: 'تشكيلة نسيج الجوت المختارة', country: 'المملكة العربية السعودية', moderationStatus: 'approved', isFeatured: true },
    { slug: 'naseej-al-jute', name: 'Naseej Al Jute Collection', tagline: 'Curated by Naseej Al Jute', country: 'Saudi Arabia', moderationStatus: 'approved', isFeatured: true });
  const FABRICS = [
    ['nj-summer-white', 'NJ-S01', 'summer', 'أبيض صيفي فاخر', 'Premium Summer White', 'أبيض', 'White', '#FFFFFF', 45, 'summer-fabrics'],
    ['nj-winter-grey', 'NJ-W01', 'winter', 'رمادي شتوي', 'Winter Grey', 'رمادي', 'Grey', '#8A8A8A', 55, 'winter-fabrics'],
  ];
  const fabrics = [];
  for (const [slug, code, season, ar, en, car, cen, colorHex, pricePerMeter, cat] of FABRICS) {
    const common = { slug, code, season, colorHex, pricePerMeter, metersPerThobe: 3.5, stockMeters: 500, brand: brand.documentId,
      categories: [cats[cat].documentId], isFeatured: true, isAvailable: true, isCustomizable: true, sellByMeter: true, moderationStatus: 'approved' };
    fabrics.push(await createLocalized(strapi, 'api::fabric.fabric',
      { ...common, name: ar, color: car, description: `${ar} — قماش مختار لتفصيل الثياب الرجالية.` },
      { ...common, name: en, color: cen, description: `${en} — a hand-picked fabric for men's thobes.` }));
  }

  // --- thobe styles (tailored products: price = tailoring fee)
  const STYLES = [
    ['saudi-thobe', 'saudi', 180, 'الثوب السعودي', 'Saudi Thobe', 'saudi-thobes'],
    ['kuwaiti-thobe', 'kuwaiti', 190, 'الثوب الكويتي', 'Kuwaiti Thobe', 'kuwaiti-thobes'],
    ['qatari-thobe', 'qatari', 190, 'الثوب القطري', 'Qatari Thobe', 'qatari-thobes'],
    ['emirati-thobe', 'emirati', 190, 'الكندورة الإماراتية', 'Emirati Kandura', 'emirati-thobes'],
  ];
  for (const [i, [slug, thobeStyle, price, ar, en, cat]] of STYLES.entries()) {
    const common = { slug, thobeStyle, price, productType: 'tailored_thobe', season: 'all_season', isCustomizable: true, isFeatured: true,
      sortOrder: i, leadTimeDays: 7, defaultFabric: fabrics[0].documentId,
      categories: [cats[cat].documentId, cats['summer-thobes'].documentId, cats['winter-thobes'].documentId] };
    await createLocalized(strapi, 'api::product.product',
      { ...common, name: ar, shortDescription: `${ar} مفصّل على مقاسك بالقماش الذي تختاره.`, badge: 'تفصيل' },
      { ...common, name: en, shortDescription: `A ${en.toLowerCase()} tailored to your measurements in the fabric you choose.`, badge: 'Bespoke' });
  }

  // --- pages
  const PAGES = [
    ['about', 'about', 'من نحن', 'About us',
      'نسيج الجوت — خياط ثياب رجالية رائد في المدينة المنورة. أقمشة فاخرة، وتقنيات حديثة، وحرفية كلاسيكية.',
      "Naseej Al Jute — a leading men's thobe tailor in Madinah Al Munawwarah. Premium fabrics, modern technology, classical craftsmanship."],
    ['terms', 'legal', 'الشروط والأحكام', 'Terms & conditions', 'الشروط والأحكام الخاصة باستخدام متجر نسيج الجوت.', 'Terms governing the use of the Naseej Al Jute store.'],
    ['privacy-policy', 'legal', 'سياسة الخصوصية', 'Privacy policy', 'كيف نجمع بياناتك ونحميها وفق نظام حماية البيانات الشخصية.', 'How we collect and protect your data under the Saudi PDPL.'],
    ['shipping-returns', 'legal', 'الشحن والاسترجاع', 'Shipping & returns', 'سياسة الشحن والتوصيل والاسترجاع للثياب الجاهزة والمفصلة.', 'Shipping, delivery and return policy for ready-made and tailored thobes.'],
    ['partners', 'partner', 'انضم إلى نسيج الجوت', 'Partner with Naseej Al Jute',
      'موردو الأقمشة ومحلات الخياطة في المدينة المنورة: اعرضوا منتجاتكم وخدماتكم لعملاء نسيج الجوت.',
      'Fabric suppliers and Madinah tailor shops: showcase your products and services to Naseej Al Jute customers.'],
  ];
  for (const [slug, template, ar, en, dar, den] of PAGES) {
    await createLocalized(strapi, 'api::page.page',
      { slug, template, title: ar, excerpt: dar, sections: [{ __component: 'sections.rich-text', body: [h(ar), p(dar)] }] },
      { slug, template, title: en, excerpt: den, sections: [{ __component: 'sections.rich-text', body: [h(en), p(den)] }] });
  }

  // --- global
  const menu = (lang) => {
    const t = (ar, en) => (lang === 'ar' ? ar : en);
    const L = (path) => `/${lang}${path}`;
    return [
      { label: t('الرئيسية', 'Home'), url: L('') },
      { label: t('تفصيل الثياب', 'Thobes'), url: L('/thobes'), children: [
        link(t('الثياب الصيفية', 'Summer thobes'), L('/category/summer-thobes'), 'text'),
        link(t('الثياب الشتوية', 'Winter thobes'), L('/category/winter-thobes'), 'text'),
        link(t('ثوب سعودي', 'Saudi thobes'), L('/category/saudi-thobes'), 'text'),
        link(t('ثوب كويتي', 'Kuwaiti thobes'), L('/category/kuwaiti-thobes'), 'text'),
        link(t('ثوب قطري', 'Qatari thobes'), L('/category/qatari-thobes'), 'text'),
        link(t('ثوب إماراتي', 'Emirati thobes'), L('/category/emirati-thobes'), 'text'),
      ] },
      { label: t('الأقمشة', 'Fabrics'), url: L('/fabrics'), children: [
        link(t('أقمشة صيفية', 'Summer fabrics'), L('/category/summer-fabrics'), 'text'),
        link(t('أقمشة شتوية', 'Winter fabrics'), L('/category/winter-fabrics'), 'text'),
        link(t('العلامات التجارية', 'Fabric brands'), L('/brands'), 'text'),
      ] },
      { label: t('صمم ثوبك', 'Design your thobe'), url: L('/design-your-thobe') },
      { label: t('خدماتنا', 'Services'), url: L('/services') },
      { label: t('سوق الخياطين', 'Tailor marketplace'), url: L('/marketplace') },
      { label: t('خياطين المدينة', 'Madinah tailors'), url: L('/tailors-in-madinah') },
      { label: t('المدونة', 'Journal'), url: L('/blog') },
    ];
  };
  const footer = (lang) => {
    const t = (ar, en) => (lang === 'ar' ? ar : en);
    const L = (path) => `/${lang}${path}`;
    return [
      { title: t('عن نسيج الجوت', 'About'), links: [
        link(t('من نحن', 'About us'), L('/about'), 'text'), link(t('الأسئلة الشائعة', 'FAQ'), L('/faq'), 'text'),
        link(t('الشروط والأحكام', 'Terms'), L('/terms'), 'text'), link(t('سياسة الخصوصية', 'Privacy'), L('/privacy-policy'), 'text'),
        link(t('الشحن والاسترجاع', 'Shipping & returns'), L('/shipping-returns'), 'text'),
      ] },
      { title: t('الشركاء', 'Partners'), links: [
        link(t('سجّل كمورد أقمشة', 'Become a fabric supplier'), L('/partners#supplier'), 'text'),
        link(t('سجّل محل خياطة', 'List your tailor shop'), L('/partners#tailor'), 'text'),
      ] },
      { title: t('الدعم', 'Support'), links: [
        link(t('تواصل معنا', 'Contact us'), L('/contact'), 'text'), link(t('حسابي', 'My account'), L('/account'), 'text'),
        link(t('طلباتي', 'My orders'), L('/account/orders'), 'text'),
      ] },
    ];
  };
  const description = {
    ar: 'نسيج الجوت — خياط ثياب رجالية رائد في المدينة المنورة. أقمشة فاخرة، تقنيات حديثة، وحرفية كلاسيكية. فصّل ثوبك أونلاين.',
    en: "Naseej Al Jute — a leading men's thobe tailor in Madinah. Premium fabrics, modern technology, classical craftsmanship. Design your thobe online.",
  };
  await createLocalized(strapi, 'api::global.global', {
    siteName: 'نسيج الجوت', tagline: 'للخياطة الرجالية', headerMenu: menu('ar'), footerColumns: footer('ar'),
    footerText: 'صُنع بإتقان في المدينة المنورة', contact: { address: 'المدينة المنورة، المملكة العربية السعودية' }, theme: {},
    defaultSeo: { metaTitle: 'نسيج الجوت | خياط ثياب رجالية في المدينة المنورة', metaDescription: description.ar, metaRobots: 'index, follow' },
  }, {
    siteName: 'Naseej Al Jute', tagline: "Men's Tailoring", headerMenu: menu('en'), footerColumns: footer('en'),
    footerText: 'Crafted in Madinah Al Munawwarah', contact: { address: 'Madinah Al Munawwarah, Saudi Arabia' }, theme: {},
    defaultSeo: { metaTitle: "Naseej Al Jute | Men's Thobe Tailor in Madinah", metaDescription: description.en, metaRobots: 'index, follow' },
  }, { publish: false });

  // --- homepage (Richy-style flow: hero → categories → designer CTA → products → fabrics → brands → services → tailors → partners → FAQ)
  const thobeCats = ['summer-thobes', 'winter-thobes', 'saudi-thobes', 'kuwaiti-thobes', 'qatari-thobes', 'emirati-thobes'].map((s) => cats[s].documentId);
  const home = (lang) => {
    const t = (ar, en) => (lang === 'ar' ? ar : en);
    return [
      { __component: 'sections.hero-slider', autoplay: true, intervalMs: 6000, slides: [] },
      { __component: 'sections.category-showcase', title: t('أقسامنا', 'Shop by category'), layout: 'mega-cards', categories: thobeCats },
      { __component: 'sections.customizer-cta', title: t('صمم ثوبك', 'Design your thobe'),
        text: t('اختر القماش، ثم الياقة والصدر والجيب والكم، وأضف سديري — ونحن نفصّله على مقاسك.', 'Pick a fabric, then collar, placket, pocket and sleeve, add a sederi — we tailor it to your measurements.'),
        cta: link(t('ابدأ التصميم', 'Start designing'), `/${lang}/design-your-thobe`),
        steps: [
          { title: t('اختر القماش', 'Choose fabric') }, { title: t('صمم التفاصيل', 'Design details') },
          { title: t('أضف مقاساتك', 'Add measurements') }, { title: t('استلم ثوبك', 'Receive your thobe') },
        ] },
      { __component: 'sections.product-carousel', title: t('تفصيل الثياب', 'Tailored thobes'), source: 'featured', limit: 8,
        viewAll: link(t('عرض الكل', 'View all'), `/${lang}/thobes`, 'text') },
      { __component: 'sections.fabric-carousel', title: t('الأقمشة الصيفية والشتوية', 'Summer & winter fabrics'), source: 'featured', limit: 8,
        viewAll: link(t('عرض الكل', 'View all'), `/${lang}/fabrics`, 'text') },
      { __component: 'sections.brand-strip', title: t('علامات الأقمشة الشريكة', 'Partner fabric brands'), brands: [brand.documentId] },
      { __component: 'sections.services-grid', title: t('خدماتنا', 'Our services'), services: services.map((s) => s.documentId) },
      { __component: 'sections.tailor-shop-list', title: t('دليل خياطين الثياب الرجالية في المدينة المنورة', "Men's thobe tailors in Madinah"), limit: 6,
        viewAll: link(t('عرض الدليل', 'View directory'), `/${lang}/tailors-in-madinah`, 'text') },
      { __component: 'sections.partner-cta', title: t('كن شريكاً لنسيج الجوت', 'Become a Naseej Al Jute partner'),
        text: t('موردو الأقمشة ومحلات الخياطة: انضموا واعرضوا منتجاتكم لعملائنا.', 'Fabric suppliers and tailor shops: join us and reach our customers.'),
        supplierCta: link(t('سجّل كمورد أقمشة', 'Join as fabric supplier'), `/${lang}/register?type=supplier`),
        tailorCta: link(t('سجّل محل خياطة', 'List your tailor shop'), `/${lang}/register?type=tailor`, 'outline') },
      { __component: 'sections.faq-list', title: t('الأسئلة الشائعة', 'Frequently asked questions'), faqs: faqIds },
    ];
  };
  await createLocalized(strapi, 'api::homepage.homepage',
    { title: 'الرئيسية', sections: home('ar'), seo: { metaTitle: 'نسيج الجوت | خياط ثياب رجالية في المدينة المنورة', metaDescription: description.ar } },
    { title: 'Home', sections: home('en'), seo: { metaTitle: "Naseej Al Jute | Men's Thobe Tailor in Madinah", metaDescription: description.en } });

  strapi.log.info('[seed] done');
};
