'use strict';

/**
 * Document Service middleware: when an entry with an `seo` component is created or its SEO
 * component is saved empty, fill metaTitle / metaDescription from the entry itself so no
 * published page ever ships without a title and description.
 */
const SOURCES = {
  'api::page.page': ['title', 'excerpt'],
  'api::service.service': ['title', 'summary'],
  'api::product-category.product-category': ['name', 'description'],
  'api::product.product': ['name', 'shortDescription'],
  'api::fabric-brand.fabric-brand': ['name', 'tagline'],
  'api::fabric.fabric': ['name', 'description'],
  'api::tailor-shop.tailor-shop': ['name', 'shortDescription'],
  'api::article.article': ['title', 'excerpt'],
  'api::article-category.article-category': ['name', 'description'],
};

const SITE = { ar: 'نسيج الجوت', en: 'Naseej Al Jute' };

const clip = (s, max) => {
  const clean = String(s || '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
};

module.exports = (strapi) => {
  strapi.documents.use(async (context, next) => {
    const fields = SOURCES[context.uid];
    if (!fields || !['create', 'update'].includes(context.action)) return next();
    const data = context.params?.data;
    if (!data) return next();

    const [titleField, descField] = fields;
    const isCreate = context.action === 'create';
    let title = data[titleField];
    let desc = data[descField];
    if (!isCreate && data.seo === undefined) {
      // An update can also create a new locale version: only fill when that version has no SEO yet.
      const { documentId, locale } = context.params;
      const current = documentId
        ? await strapi.documents(context.uid).findOne({ documentId, locale, status: 'draft', populate: { seo: true } })
        : null;
      if (current?.seo?.metaTitle) return next();
      if (current && !title) title = current[titleField];
      if (current && desc === undefined) desc = current[descField];
    }

    const seo = data.seo && typeof data.seo === 'object' ? { ...data.seo } : {};
    const site = SITE[context.params.locale] || SITE.ar;
    if (!seo.metaTitle && title) seo.metaTitle = clip(`${title} | ${site}`, 70);
    if (!seo.metaDescription && typeof desc === 'string' && desc.trim()) seo.metaDescription = clip(desc, 160);
    if (Object.keys(seo).length) data.seo = seo;
    return next();
  });
};
