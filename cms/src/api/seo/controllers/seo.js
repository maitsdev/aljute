'use strict';

const { LOCALES, DEFAULT_LOCALE, ROUTES, STATIC_PATHS, pathFor } = require('../../../utils/routes');

/**
 * GET /api/seo/sitemap
 * Every indexable, published URL with hreflang alternates, for the frontend's sitemap.xml.
 * Entries whose seo.preventIndexing is true are excluded.
 */
module.exports = () => ({
  async sitemap(ctx) {
    const baseUrl = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
    const entries = [];

    for (const p of STATIC_PATHS) {
      const alternates = Object.fromEntries(LOCALES.map((l) => [l, `${baseUrl}/${l}${p}`]));
      for (const l of LOCALES) {
        entries.push({ type: 'static', loc: alternates[l], locale: l, alternates: { ...alternates, 'x-default': alternates[DEFAULT_LOCALE] }, changefreq: 'weekly', priority: p === '' ? 1 : 0.8 });
      }
    }

    for (const uid of Object.keys(ROUTES)) {
      const docs = [];
      for (const locale of LOCALES) {
        const found = await strapi.documents(uid).findMany({
          locale, status: 'published', fields: ['slug', 'updatedAt'], populate: { seo: { fields: ['preventIndexing'] } }, limit: 5000,
        });
        docs.push(...found.map((d) => ({ ...d, locale })));
      }
      const byDoc = new Map();
      for (const d of docs) {
        if (d.seo?.preventIndexing) continue;
        if (!byDoc.has(d.documentId)) byDoc.set(d.documentId, []);
        byDoc.get(d.documentId).push(d);
      }
      for (const versions of byDoc.values()) {
        const alternates = Object.fromEntries(versions.map((v) => [v.locale, `${baseUrl}${pathFor(uid, v.slug, v.locale)}`]));
        alternates['x-default'] = alternates[DEFAULT_LOCALE] || Object.values(alternates)[0];
        for (const v of versions) {
          entries.push({
            type: uid.split('.').pop(), loc: alternates[v.locale], locale: v.locale, lastmod: v.updatedAt, alternates,
            changefreq: uid.includes('product') || uid.includes('fabric') ? 'daily' : 'weekly',
            priority: uid.includes('product') || uid.includes('fabric') ? 0.9 : 0.7,
          });
        }
      }
    }

    ctx.set('Cache-Control', 'public, max-age=300');
    ctx.body = { data: { baseUrl, total: entries.length, entries } };
  },

  async redirects(ctx) {
    const list = await strapi.documents('api::redirect.redirect').findMany({ fields: ['source', 'destination', 'permanent'], limit: 5000 });
    ctx.set('Cache-Control', 'public, max-age=300');
    ctx.body = { data: list.map(({ source, destination, permanent }) => ({ source, destination, permanent })) };
  },
});
