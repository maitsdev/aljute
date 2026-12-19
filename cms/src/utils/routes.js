'use strict';

/**
 * Frontend URL patterns. The sitemap and canonical URLs are built from these, so keep them in
 * sync with the frontend router. Every locale is prefixed (/ar/..., /en/...); "ar" is x-default.
 */
const LOCALES = ['ar', 'en'];
const DEFAULT_LOCALE = 'ar';

const ROUTES = {
  'api::page.page': (slug) => `/${slug}`,
  'api::service.service': (slug) => `/services/${slug}`,
  'api::product-category.product-category': (slug) => `/category/${slug}`,
  'api::product.product': (slug) => `/thobes/${slug}`,
  'api::fabric.fabric': (slug) => `/fabrics/${slug}`,
  'api::fabric-brand.fabric-brand': (slug) => `/brands/${slug}`,
  'api::tailor-shop.tailor-shop': (slug) => `/tailors-in-madinah/${slug}`,
  'api::article.article': (slug) => `/blog/${slug}`,
  'api::article-category.article-category': (slug) => `/blog/category/${slug}`,
};

// Static listing pages the frontend renders (included in the sitemap).
const STATIC_PATHS = ['', '/thobes', '/fabrics', '/brands', '/services', '/marketplace', '/tailors-in-madinah', '/blog', '/design-your-thobe', '/faq', '/contact'];

const pathFor = (uid, slug, locale) => {
  const build = ROUTES[uid];
  if (!build) return null;
  if (uid === 'api::page.page' && (slug === 'home' || slug === '')) return `/${locale}`;
  return `/${locale}${build(slug)}`;
};

module.exports = { LOCALES, DEFAULT_LOCALE, ROUTES, STATIC_PATHS, pathFor };
