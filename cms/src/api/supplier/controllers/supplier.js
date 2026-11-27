'use strict';

const { requireRole } = require('../../../utils/auth');
const { pick, assert, isNonEmptyString, optionalString, isPositiveNumber, isEmail, isPhone, isLocale, mediaIds } = require('../../../utils/input');
const { uniqueSlug } = require('../../../utils/slug');
const { toHalalas, fromHalalas } = require('../../../utils/money');
const { getStoreSettings } = require('../../../utils/settings');
const { media } = require('../../../utils/present');

const BRAND = 'api::fabric-brand.fabric-brand';
const FABRIC = 'api::fabric.fabric';
const ORDER = 'api::order.order';

const BRAND_FIELDS = ['tagline', 'description', 'logo', 'coverImage', 'country', 'website', 'contactEmail', 'contactPhone'];
const FABRIC_FIELDS = ['name', 'code', 'description', 'season', 'composition', 'color', 'colorHex', 'pattern', 'weightGsm',
  'originCountry', 'widthCm', 'pricePerMeter', 'metersPerThobe', 'images', 'swatch', 'stockMeters', 'isAvailable',
  'isCustomizable', 'sellByMeter', 'careInstructions', 'categories'];

const localeOf = (ctx) => (isLocale(ctx.query.locale) ? ctx.query.locale : 'ar');

const getOwnBrand = async (ctx, user) => {
  const brand = await strapi.documents(BRAND).findFirst({
    filters: { owner: { id: user.id } }, status: 'draft', locale: 'ar', populate: { logo: true, coverImage: true },
  });
  if (!brand) ctx.throw(404, 'No fabric brand is linked to this account. Contact Naseej Al Jute support.');
  return brand;
};

const validateFabric = async (data, isCreate) => {
  if (isCreate || data.name !== undefined) assert(isNonEmptyString(data.name, 120), 'name is required');
  if (isCreate || data.pricePerMeter !== undefined) assert(isPositiveNumber(data.pricePerMeter, 100000) && data.pricePerMeter > 0, 'pricePerMeter must be > 0');
  if (data.metersPerThobe !== undefined) assert(isPositiveNumber(data.metersPerThobe, 10), 'metersPerThobe must be 0-10');
  if (data.stockMeters !== undefined) assert(isPositiveNumber(data.stockMeters, 1000000), 'stockMeters is invalid');
  for (const k of ['weightGsm', 'widthCm']) if (data[k] !== undefined && data[k] !== null) assert(Number.isInteger(data[k]) && data[k] >= 0 && data[k] < 10000, `${k} is invalid`);
  if (data.season !== undefined) assert(['summer', 'winter', 'all_season'].includes(data.season), 'invalid season');
  if (data.pattern !== undefined) assert(['plain', 'striped', 'textured', 'checked', 'twill', 'other'].includes(data.pattern), 'invalid pattern');
  if (data.colorHex !== undefined && data.colorHex !== null) assert(/^#[0-9A-Fa-f]{6}$/.test(data.colorHex), 'colorHex must look like #RRGGBB');
  for (const k of ['isAvailable', 'isCustomizable', 'sellByMeter']) if (data[k] !== undefined) assert(typeof data[k] === 'boolean', `${k} must be boolean`);
  for (const k of ['code', 'composition', 'color', 'originCountry']) assert(optionalString(data[k], 120), `${k} is too long`);
  for (const k of ['description', 'careInstructions']) assert(optionalString(data[k], 3000), `${k} is too long`);
  if (data.images !== undefined) data.images = mediaIds(data.images, { multiple: true, max: 12 });
  if (data.swatch !== undefined) data.swatch = mediaIds(data.swatch);
  if (data.categories !== undefined) {
    assert(Array.isArray(data.categories) && data.categories.length <= 10 && data.categories.every((c) => typeof c === 'string'), 'categories must be documentIds');
    const found = await strapi.documents('api::product-category.product-category').findMany({
      filters: { documentId: { $in: data.categories }, categoryType: 'fabric' }, status: 'published', locale: 'ar',
    });
    assert(found.length === new Set(data.categories).size, 'categories must be published fabric categories');
  }
  return data;
};

const presentFabric = (f, liveIds) => ({
  documentId: f.documentId, locale: f.locale, name: f.name, slug: f.slug, code: f.code, description: f.description,
  season: f.season, composition: f.composition, color: f.color, colorHex: f.colorHex, pattern: f.pattern,
  weightGsm: f.weightGsm, originCountry: f.originCountry, widthCm: f.widthCm,
  pricePerMeter: Number(f.pricePerMeter), metersPerThobe: Number(f.metersPerThobe), stockMeters: Number(f.stockMeters),
  isAvailable: f.isAvailable, isCustomizable: f.isCustomizable, sellByMeter: f.sellByMeter, careInstructions: f.careInstructions,
  images: media(f.images), swatch: media(f.swatch), categories: (f.categories || []).map((c) => ({ documentId: c.documentId, name: c.name })),
  moderationStatus: f.moderationStatus, reviewNote: f.reviewNote || null, isLive: liveIds.has(f.documentId), updatedAt: f.updatedAt,
});

const liveSet = async (documentIds) => {
  if (!documentIds.length) return new Set();
  const live = await strapi.documents(FABRIC).findMany({ filters: { documentId: { $in: documentIds } }, status: 'published', fields: ['documentId'], limit: documentIds.length });
  return new Set(live.map((f) => f.documentId));
};

const fabricPopulate = { images: true, swatch: true, categories: { fields: ['name'] } };

const getOwnFabric = async (ctx, brand, locale = 'ar') => {
  const fabric = await strapi.documents(FABRIC).findFirst({
    filters: { documentId: ctx.params.id, brand: { documentId: brand.documentId } }, status: 'draft', locale, populate: fabricPopulate,
  });
  if (!fabric) ctx.throw(404, 'Fabric not found');
  return fabric;
};

const getBrand = async (ctx) => {
  const user = requireRole(ctx, 'supplier');
  const brand = await getOwnBrand(ctx, user);
  const live = await strapi.documents(BRAND).findFirst({ filters: { documentId: brand.documentId }, status: 'published' });
  ctx.body = {
    data: {
      documentId: brand.documentId, name: brand.name, slug: brand.slug, tagline: brand.tagline, description: brand.description,
      logo: media(brand.logo), coverImage: media(brand.coverImage), country: brand.country, website: brand.website,
      contactEmail: brand.contactEmail, contactPhone: brand.contactPhone, moderationStatus: brand.moderationStatus,
      reviewNote: brand.reviewNote || null, isLive: Boolean(live),
    },
  };
};

module.exports = () => ({
  getBrand: (ctx) => getBrand(ctx),

  /** Edits go to the draft; an admin reviews and publishes them. */
  async updateBrand(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const data = pick(ctx.request.body?.data ?? ctx.request.body, BRAND_FIELDS);
    assert(optionalString(data.tagline, 160) && optionalString(data.country, 80) && optionalString(data.website, 255), 'field too long');
    assert(data.contactEmail === undefined || data.contactEmail === null || isEmail(data.contactEmail), 'contactEmail is invalid');
    assert(data.contactPhone === undefined || data.contactPhone === null || isPhone(data.contactPhone), 'contactPhone is invalid');
    assert(data.description === undefined || data.description === null || Array.isArray(data.description), 'description must be Strapi blocks');
    if (data.logo !== undefined) data.logo = mediaIds(data.logo);
    if (data.coverImage !== undefined) data.coverImage = mediaIds(data.coverImage);
    await strapi.documents(BRAND).update({
      documentId: brand.documentId, locale: localeOf(ctx),
      data: { ...data, moderationStatus: brand.moderationStatus === 'suspended' ? 'suspended' : 'pending' },
    });
    return getBrand(ctx);
  },

  async listFabrics(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const fabrics = await strapi.documents(FABRIC).findMany({
      filters: { brand: { documentId: brand.documentId } }, status: 'draft', locale: localeOf(ctx),
      sort: ['updatedAt:desc'], limit: 200, populate: fabricPopulate,
    });
    const live = await liveSet(fabrics.map((f) => f.documentId));
    ctx.body = { data: fabrics.map((f) => presentFabric(f, live)) };
  },

  async getFabric(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const fabric = await getOwnFabric(ctx, brand, localeOf(ctx));
    ctx.body = { data: presentFabric(fabric, await liveSet([fabric.documentId])) };
  },

  /** New fabrics are saved as drafts with moderationStatus "pending" until an admin publishes them. */
  async createFabric(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    assert(brand.moderationStatus !== 'suspended' && brand.moderationStatus !== 'rejected', 'Your brand account cannot submit fabrics');
    const count = await strapi.documents(FABRIC).count({ filters: { brand: { documentId: brand.documentId } }, status: 'draft' });
    assert(count < 500, 'Fabric limit reached');
    const data = await validateFabric(pick(ctx.request.body?.data ?? ctx.request.body, FABRIC_FIELDS), true);
    // Always created in the default locale (where the brand lives); translations are added with PUT ?locale=en.
    const created = await strapi.documents(FABRIC).create({
      locale: 'ar',
      data: { ...data, slug: uniqueSlug(data.code || data.name, 'fabric'), brand: brand.documentId, moderationStatus: 'pending', isFeatured: false },
      populate: fabricPopulate,
    });
    ctx.status = 201;
    ctx.body = { data: presentFabric(created, new Set()) };
  },

  async updateFabric(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const existing = await getOwnFabric(ctx, brand, 'ar');
    const data = await validateFabric(pick(ctx.request.body?.data ?? ctx.request.body, FABRIC_FIELDS), false);
    const locale = localeOf(ctx);
    if (locale !== 'ar' && data.name) {
      // Creating/updating a translation: keep the same slug.
      data.slug = existing.slug;
    }
    const updated = await strapi.documents(FABRIC).update({
      documentId: existing.documentId, locale, data: { ...data, moderationStatus: 'pending' }, populate: fabricPopulate,
    });
    ctx.body = { data: presentFabric(updated, await liveSet([existing.documentId])) };
  },

  /** Stock / availability changes go live immediately (no re-review needed). */
  async setAvailability(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const existing = await getOwnFabric(ctx, brand, 'ar');
    const data = pick(ctx.request.body?.data ?? ctx.request.body, ['isAvailable', 'stockMeters']);
    assert(Object.keys(data).length > 0, 'Send isAvailable and/or stockMeters');
    if (data.isAvailable !== undefined) assert(typeof data.isAvailable === 'boolean', 'isAvailable must be boolean');
    if (data.stockMeters !== undefined) assert(isPositiveNumber(data.stockMeters, 1000000), 'stockMeters is invalid');
    // Update every row of the document (all locales, draft + published) directly.
    await strapi.db.query(FABRIC).updateMany({ where: { documentId: existing.documentId }, data });
    ctx.body = { data: { documentId: existing.documentId, ...data } };
  },

  /**
   * Sales report for the supplier's own fabrics (paid orders only). Only the fabric portion of
   * tailored thobes counts toward supplier sales; no customer personal data is exposed.
   */
  async sales(ctx) {
    const user = requireRole(ctx, 'supplier');
    const brand = await getOwnBrand(ctx, user);
    const settings = await getStoreSettings();
    const rate = Number(brand.commissionRate ?? settings.defaultSupplierCommissionRate) || 0;

    const filters = { paymentStatus: 'paid', items: { fabricBrand: { documentId: brand.documentId } } };
    const from = ctx.query.from ? Date.parse(ctx.query.from) : NaN;
    const to = ctx.query.to ? Date.parse(ctx.query.to) : NaN;
    if (!Number.isNaN(from) || !Number.isNaN(to)) {
      filters.paidAt = {};
      if (!Number.isNaN(from)) filters.paidAt.$gte = new Date(from).toISOString();
      if (!Number.isNaN(to)) filters.paidAt.$lte = new Date(to).toISOString();
    }

    const orders = await strapi.documents(ORDER).findMany({
      filters, sort: ['paidAt:desc'], limit: 1000,
      fields: ['orderNumber', 'paidAt', 'orderStatus', 'currency'],
      populate: { items: { populate: { fabricBrand: { fields: ['documentId'] }, fabric: { fields: ['name', 'documentId'] } } } },
    });

    let gross = 0; let units = 0; let meters = 0;
    const byFabric = new Map();
    const lines = [];
    for (const order of orders) {
      for (const item of order.items || []) {
        if (item.fabricBrand?.documentId !== brand.documentId) continue;
        const amount = toHalalas(item.fabricAmount);
        const m = Number(item.meters || 0) * item.quantity;
        gross += amount; units += item.quantity; meters += m;
        const key = item.fabric?.documentId || item.title;
        const agg = byFabric.get(key) || { fabric: item.fabric?.documentId || null, name: item.fabric?.name || item.title, units: 0, meters: 0, gross: 0 };
        agg.units += item.quantity; agg.meters += m; agg.gross += amount;
        byFabric.set(key, agg);
        lines.push({
          orderNumber: order.orderNumber, paidAt: order.paidAt, orderStatus: order.orderStatus, itemType: item.itemType,
          fabric: item.fabric?.name || item.title, quantity: item.quantity, meters: m, amount: fromHalalas(amount),
        });
      }
    }
    const commission = Math.round((gross * rate) / 100);
    ctx.body = {
      data: {
        summary: {
          currency: settings.currency, orders: orders.length, unitsSold: units, metersSold: Math.round(meters * 100) / 100,
          grossSales: fromHalalas(gross), commissionRate: rate, commission: fromHalalas(commission), netPayout: fromHalalas(gross - commission),
        },
        byFabric: [...byFabric.values()].map((f) => ({ ...f, meters: Math.round(f.meters * 100) / 100, gross: fromHalalas(f.gross) })).sort((a, b) => b.gross - a.gross),
        recent: lines.slice(0, 100),
      },
    };
  },
});
