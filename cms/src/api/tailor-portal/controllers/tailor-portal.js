'use strict';

const { requireRole } = require('../../../utils/auth');
const { pick, assert, optionalString, isEmail, isPhone, isLocale, mediaIds } = require('../../../utils/input');
const { media } = require('../../../utils/present');

const SHOP = 'api::tailor-shop.tailor-shop';
const APPOINTMENT = 'api::appointment.appointment';
const ORDER = 'api::order.order';
const FIELDS = ['shortDescription', 'description', 'logo', 'coverImage', 'gallery', 'address', 'geo', 'phone', 'whatsapp',
  'email', 'website', 'socialLinks', 'openingHours', 'specialties', 'priceRange',
  'acceptsOnlineOrders', 'tailoringPrice', 'leadTimeDays', 'establishedYear', 'payoutIban'];
const marketplace = () => strapi.service('api::marketplace.marketplace');

/** What a shop sees of an order: what to make, for whom, and how much it earns. No platform-internal fields. */
const shopOrder = (o) => ({
  orderNumber: o.orderNumber,
  createdAt: o.createdAt,
  customerName: o.customerName,
  customerPhone: o.customerPhone,
  productionStage: o.productionStage,
  stageHistory: Array.isArray(o.stageHistory) ? o.stageHistory : [],
  paymentMethod: o.paymentMethod,
  paymentStatus: o.paymentStatus,
  escrowStatus: o.escrowStatus,
  shopPayout: Number(o.shopPayout || 0),
  total: Number(o.total || 0),
  deliveryMethod: o.deliveryMethod,
  shippingAddress: o.shippingAddress || null,
  measurementMethod: o.measurementMethod,
  measurementSnapshot: o.measurementSnapshot,
  customerNotes: o.customerNotes,
  amendmentStatus: o.amendmentStatus,
  amendmentNotes: o.amendmentNotes,
  deliveredAt: o.deliveredAt,
  items: (o.items || []).map((i) => ({
    itemType: i.itemType, title: i.title, quantity: i.quantity, meters: i.meters, customization: i.customization, notes: i.notes,
  })),
});
const DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const PLATFORMS = ['instagram', 'x', 'tiktok', 'snapchat', 'youtube', 'facebook', 'whatsapp', 'linkedin', 'threads'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{3})?)?$/;
const populate = { logo: true, coverImage: true, gallery: true, address: true, geo: true, socialLinks: true, openingHours: true, specialties: true };

const localeOf = (ctx) => (isLocale(ctx.query.locale) ? ctx.query.locale : 'ar');

const getOwnShop = async (ctx, user, locale = 'ar') => {
  const shop = await strapi.documents(SHOP).findFirst({ filters: { owner: { id: user.id } }, status: 'draft', locale, populate });
  if (shop) return shop;
  const any = await strapi.documents(SHOP).findFirst({ filters: { owner: { id: user.id } }, status: 'draft', locale: 'ar', populate });
  if (!any) ctx.throw(404, 'No tailor shop is linked to this account. Contact Naseej Al Jute support.');
  return any;
};

const present = async (shop) => {
  const live = await strapi.documents(SHOP).findFirst({ filters: { documentId: shop.documentId }, status: 'published' });
  const { id, owner, logo, coverImage, gallery, commissionRate, payoutIban, ...rest } = shop;
  // The IBAN is the shop's own data: show it masked so a stolen session cannot read it in full.
  const iban = payoutIban ? `${payoutIban.slice(0, 4)}••••••••••••••••${payoutIban.slice(-4)}` : null;
  return { ...rest, payoutIban: iban, logo: media(logo), coverImage: media(coverImage), gallery: media(gallery), isLive: Boolean(live) };
};

const validate = (data) => {
  assert(optionalString(data.shortDescription, 300) && optionalString(data.website, 255), 'field too long');
  assert(data.description === undefined || data.description === null || Array.isArray(data.description), 'description must be Strapi blocks');
  for (const k of ['phone', 'whatsapp']) assert(data[k] === undefined || data[k] === null || isPhone(data[k]), `${k} is invalid`);
  assert(data.email === undefined || data.email === null || isEmail(data.email), 'email is invalid');
  if (data.acceptsOnlineOrders !== undefined) assert(typeof data.acceptsOnlineOrders === 'boolean', 'acceptsOnlineOrders must be true or false');
  if (data.tailoringPrice !== undefined && data.tailoringPrice !== null) {
    assert(typeof data.tailoringPrice === 'number' && data.tailoringPrice >= 0 && data.tailoringPrice <= 100000, 'tailoringPrice must be 0-100000 SAR');
  }
  if (data.leadTimeDays !== undefined && data.leadTimeDays !== null) {
    assert(Number.isInteger(data.leadTimeDays) && data.leadTimeDays >= 1 && data.leadTimeDays <= 90, 'leadTimeDays must be 1-90');
  }
  if (data.establishedYear !== undefined && data.establishedYear !== null) {
    assert(Number.isInteger(data.establishedYear) && data.establishedYear >= 1900 && data.establishedYear <= new Date().getFullYear(), 'establishedYear is invalid');
  }
  if (data.payoutIban !== undefined && data.payoutIban !== null) {
    data.payoutIban = String(data.payoutIban).replace(/\s+/g, '').toUpperCase();
    assert(/^SA\d{22}$/.test(data.payoutIban), 'payoutIban must be a Saudi IBAN (SA + 22 digits)');
  }
  if (data.priceRange !== undefined) assert(['budget', 'mid', 'premium'].includes(data.priceRange), 'invalid priceRange');
  if (data.logo !== undefined) data.logo = mediaIds(data.logo);
  if (data.coverImage !== undefined) data.coverImage = mediaIds(data.coverImage);
  if (data.gallery !== undefined) data.gallery = mediaIds(data.gallery, { multiple: true, max: 20 });
  if (data.address !== undefined && data.address !== null) {
    data.address = pick(data.address, ['line1', 'district', 'city', 'region', 'postalCode', 'country', 'nationalAddressCode']);
    for (const v of Object.values(data.address)) assert(optionalString(v, 160), 'address field too long');
  }
  if (data.geo !== undefined && data.geo !== null) {
    data.geo = pick(data.geo, ['latitude', 'longitude', 'googleMapsUrl']);
    if (data.geo.latitude !== undefined) assert(typeof data.geo.latitude === 'number' && Math.abs(data.geo.latitude) <= 90, 'invalid latitude');
    if (data.geo.longitude !== undefined) assert(typeof data.geo.longitude === 'number' && Math.abs(data.geo.longitude) <= 180, 'invalid longitude');
    assert(optionalString(data.geo.googleMapsUrl, 500), 'googleMapsUrl too long');
  }
  if (data.socialLinks !== undefined) {
    assert(Array.isArray(data.socialLinks) && data.socialLinks.length <= 10, 'socialLinks must be an array');
    data.socialLinks = data.socialLinks.map((l) => {
      assert(PLATFORMS.includes(l?.platform) && typeof l.url === 'string' && /^https?:\/\//.test(l.url) && l.url.length < 300, 'invalid social link');
      return { platform: l.platform, url: l.url };
    });
  }
  if (data.openingHours !== undefined) {
    assert(Array.isArray(data.openingHours) && data.openingHours.length <= 7, 'openingHours must be up to 7 days');
    data.openingHours = data.openingHours.map((h) => {
      assert(DAYS.includes(h?.day), 'invalid day');
      const out = { day: h.day, isClosed: Boolean(h.isClosed) };
      for (const k of ['opensAt', 'closesAt', 'opensAt2', 'closesAt2']) {
        if (h[k]) { assert(TIME.test(h[k]), `${k} must be HH:mm`); out[k] = h[k].length === 5 ? `${h[k]}:00.000` : h[k]; }
      }
      return out;
    });
  }
  if (data.specialties !== undefined) {
    assert(Array.isArray(data.specialties) && data.specialties.length <= 12, 'specialties must be an array');
    data.specialties = data.specialties.map((s) => {
      assert(typeof s?.title === 'string' && s.title.length > 0 && s.title.length <= 80 && optionalString(s.text, 300), 'invalid specialty');
      return { title: s.title, text: s.text || null };
    });
  }
  return data;
};

module.exports = () => ({
  async getShop(ctx) {
    const user = requireRole(ctx, 'tailor');
    ctx.body = { data: await present(await getOwnShop(ctx, user, localeOf(ctx))) };
  },

  /** Saves to the draft; the shop listing is updated once an admin reviews and publishes. */
  async updateShop(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const data = validate(pick(ctx.request.body?.data ?? ctx.request.body, FIELDS));
    const updated = await strapi.documents(SHOP).update({
      documentId: shop.documentId, locale: localeOf(ctx), populate,
      data: { ...data, moderationStatus: shop.moderationStatus === 'suspended' ? 'suspended' : 'pending' },
    });
    ctx.body = { data: await present(updated) };
  },

  async listAppointments(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const list = await strapi.documents(APPOINTMENT).findMany({
      filters: { tailorShop: { documentId: shop.documentId } }, sort: ['preferredDate:asc'], limit: 200,
      populate: { service: { fields: ['title'] } },
    });
    ctx.body = { data: list.map(({ id, customer, ...rest }) => rest) };
  },

  async updateAppointment(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const appt = await strapi.documents(APPOINTMENT).findFirst({ filters: { documentId: ctx.params.id, tailorShop: { documentId: shop.documentId } } });
    if (!appt) return ctx.notFound('Appointment not found');
    const status = (ctx.request.body?.data ?? ctx.request.body)?.appointmentStatus;
    assert(['confirmed', 'completed', 'cancelled'].includes(status), 'appointmentStatus must be confirmed, completed or cancelled');
    const updated = await strapi.documents(APPOINTMENT).update({ documentId: appt.documentId, data: { appointmentStatus: status } });
    ctx.body = { data: { documentId: updated.documentId, appointmentStatus: updated.appointmentStatus } };
  },

  /** GET /tailor/orders?stage=open|completed|<stage> — marketplace orders routed to this shop. */
  async listOrders(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const filters = { tailorShop: { documentId: shop.documentId }, productionStage: { $ne: 'awaiting_payment' } };
    const stage = ctx.query.stage;
    if (stage === 'open') filters.productionStage = { $notIn: ['awaiting_payment', 'completed', 'cancelled'] };
    else if (marketplace().STAGES.includes(stage) && stage !== 'awaiting_payment') filters.productionStage = stage;
    const list = await strapi.documents(ORDER).findMany({
      filters, sort: ['createdAt:desc'], limit: 200, populate: { items: true, shippingAddress: true },
    });
    ctx.body = { data: list.map(shopOrder), meta: { payouts: await marketplace().payoutSummary(shop.documentId) } };
  },

  /** PATCH /tailor/orders/:orderNumber { stage, note? } — move an order along the production pipeline. */
  async updateOrder(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const order = await strapi.documents(ORDER).findFirst({
      filters: { orderNumber: ctx.params.orderNumber, tailorShop: { documentId: shop.documentId } },
    });
    if (!order) return ctx.notFound('Order not found');
    const body = ctx.request.body?.data ?? ctx.request.body ?? {};
    assert(optionalString(body.note, 500), 'note is too long');
    await marketplace().shopAdvance(order, body.stage, body.note);
    const updated = await strapi.documents(ORDER).findOne({ documentId: order.documentId, populate: { items: true, shippingAddress: true } });
    ctx.body = { data: shopOrder(updated) };
  },

  /** PUT /tailor/reviews/:id/reply { reply } — public answer to a review of this shop. */
  async replyReview(ctx) {
    const user = requireRole(ctx, 'tailor');
    const shop = await getOwnShop(ctx, user);
    const review = await strapi.documents('api::review.review').findFirst({
      filters: { documentId: ctx.params.id, tailorShop: { documentId: shop.documentId } },
    });
    if (!review) return ctx.notFound('Review not found');
    const reply = (ctx.request.body?.data ?? ctx.request.body ?? {}).reply;
    assert(reply === null || (typeof reply === 'string' && reply.length <= 1000), 'reply must be up to 1000 characters');
    const updated = await strapi.documents('api::review.review').update({ documentId: review.documentId, data: { shopReply: reply || null } });
    ctx.body = { data: { documentId: updated.documentId, shopReply: updated.shopReply } };
  },
});
