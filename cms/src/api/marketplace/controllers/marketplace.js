'use strict';

const { isLocale } = require('../../../utils/input');
const { media } = require('../../../utils/present');
const { getStoreSettings } = require('../../../utils/settings');

const SHOP = 'api::tailor-shop.tailor-shop';
const REVIEW = 'api::review.review';
const SORTS = {
  rating: ['isFeatured:desc', 'rating:desc', 'reviewCount:desc'],
  reviews: ['reviewCount:desc', 'rating:desc'],
  price_asc: ['tailoringPrice:asc', 'rating:desc'],
  price_desc: ['tailoringPrice:desc', 'rating:desc'],
  fastest: ['leadTimeDays:asc', 'rating:desc'],
  newest: ['createdAt:desc'],
};

const card = (shop, settings) => ({
  documentId: shop.documentId,
  name: shop.name,
  slug: shop.slug,
  shortDescription: shop.shortDescription,
  logo: media(shop.logo),
  coverImage: media(shop.coverImage),
  city: shop.address?.city || null,
  district: shop.address?.district || null,
  specialties: (shop.specialties || []).map((s) => s.title),
  priceRange: shop.priceRange,
  tailoringPrice: Number(shop.tailoringPrice ?? settings.defaultTailoringPrice),
  leadTimeDays: shop.leadTimeDays ?? 7,
  establishedYear: shop.establishedYear ?? null,
  rating: shop.rating === null || shop.rating === undefined ? null : Number(shop.rating),
  reviewCount: shop.reviewCount || 0,
  completedOrders: shop.completedOrders || 0,
  isVerified: Boolean(shop.isVerified),
  isFeatured: Boolean(shop.isFeatured),
  acceptsOnlineOrders: shop.acceptsOnlineOrders !== false,
});

module.exports = () => ({
  /**
   * GET /marketplace/shops?locale=&city=&specialty=&q=&sort=rating|reviews|price_asc|price_desc|fastest|newest
   *   &verified=true&minRating=4&maxPrice=300&page=&pageSize=
   * Public cards for the shop comparison grid. Only published, non-suspended shops are listed.
   */
  async shops(ctx) {
    const locale = isLocale(ctx.query.locale) ? ctx.query.locale : 'ar';
    const page = Math.max(1, parseInt(ctx.query.page, 10) || 1);
    const pageSize = Math.min(48, Math.max(1, parseInt(ctx.query.pageSize, 10) || 12));
    const filters = { moderationStatus: { $notIn: ['suspended', 'rejected'] } };
    const str = (v) => (typeof v === 'string' && v.trim() && v.length <= 80 ? v.trim() : null);
    if (str(ctx.query.city)) filters.address = { city: { $containsi: str(ctx.query.city) } };
    if (str(ctx.query.specialty)) filters.specialties = { title: { $containsi: str(ctx.query.specialty) } };
    if (str(ctx.query.q)) filters.$or = [{ name: { $containsi: str(ctx.query.q) } }, { shortDescription: { $containsi: str(ctx.query.q) } }];
    if (ctx.query.verified === 'true') filters.isVerified = true;
    if (ctx.query.online === 'true') filters.acceptsOnlineOrders = { $ne: false };
    const minRating = Number(ctx.query.minRating);
    if (minRating > 0 && minRating <= 5) filters.rating = { $gte: minRating };
    const maxPrice = Number(ctx.query.maxPrice);
    if (maxPrice > 0) filters.tailoringPrice = { $lte: maxPrice };

    // Every shop exists in the default locale (ar); English is an optional translation laid over it.
    const query = { filters, locale: 'ar', status: 'published' };
    const [list, total, settings] = await Promise.all([
      strapi.documents(SHOP).findMany({
        ...query, sort: SORTS[ctx.query.sort] || SORTS.rating, start: (page - 1) * pageSize, limit: pageSize,
        populate: { logo: true, coverImage: true, address: true, specialties: true },
      }),
      strapi.documents(SHOP).count(query),
      getStoreSettings(),
    ]);
    let translated = new Map();
    if (locale !== 'ar' && list.length) {
      const docs = await strapi.documents(SHOP).findMany({
        locale, status: 'published', filters: { documentId: { $in: list.map((s) => s.documentId) } }, populate: { specialties: true },
      });
      translated = new Map(docs.map((d) => [d.documentId, d]));
    }
    const merged = list.map((s) => {
      const tr = translated.get(s.documentId);
      return tr ? { ...s, name: tr.name, slug: tr.slug, shortDescription: tr.shortDescription ?? s.shortDescription,
        specialties: tr.specialties?.length ? tr.specialties : s.specialties } : s;
    });
    ctx.body = { data: merged.map((s) => card(s, settings)), meta: { pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } } };
  },

  /** GET /marketplace/shops/:slug/reviews — visible verified reviews, newest first. */
  async reviews(ctx) {
    const locale = isLocale(ctx.query.locale) ? ctx.query.locale : 'ar';
    const shop = await strapi.documents(SHOP).findFirst({ filters: { slug: ctx.params.slug }, locale, status: 'published' })
      || await strapi.documents(SHOP).findFirst({ filters: { slug: ctx.params.slug }, locale: 'ar', status: 'published' });
    if (!shop) return ctx.notFound('Shop not found');
    const page = Math.max(1, parseInt(ctx.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(ctx.query.pageSize, 10) || 10));
    const filters = { tailorShop: { documentId: shop.documentId }, isVisible: true };
    const [list, total] = await Promise.all([
      strapi.documents(REVIEW).findMany({ filters, sort: ['createdAt:desc'], start: (page - 1) * pageSize, limit: pageSize }),
      strapi.documents(REVIEW).count({ filters }),
    ]);
    ctx.body = {
      data: list.map((r) => ({
        documentId: r.documentId, authorName: r.authorName, rating: r.rating, fitRating: r.fitRating,
        comment: r.comment, shopReply: r.shopReply, createdAt: r.createdAt,
      })),
      meta: {
        rating: shop.rating === null ? null : Number(shop.rating), reviewCount: shop.reviewCount || 0,
        pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
      },
    };
  },

  /** GET /marketplace/stats — headline numbers for the landing page. */
  async stats(ctx) {
    const [shops, verified, completed] = await Promise.all([
      strapi.documents(SHOP).count({ locale: 'ar', status: 'published', filters: { moderationStatus: { $notIn: ['suspended', 'rejected'] } } }),
      strapi.documents(SHOP).count({ locale: 'ar', status: 'published', filters: { isVerified: true } }),
      strapi.db.query('api::order.order').count({ where: { productionStage: 'completed' } }),
    ]);
    const cities = await strapi.documents(SHOP).findMany({ locale: 'ar', status: 'published', populate: { address: true }, fields: ['id'], limit: 1000 });
    ctx.body = { data: { shops, verifiedShops: verified, completedOrders: completed, cities: new Set(cities.map((s) => s.address?.city).filter(Boolean)).size } };
  },
});
