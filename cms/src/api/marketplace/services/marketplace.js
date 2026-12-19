'use strict';

const { toHalalas, fromHalalas } = require('../../../utils/money');
const { getStoreSettings } = require('../../../utils/settings');
const { assert } = require('../../../utils/input');

const ORDER = 'api::order.order';
const SHOP = 'api::tailor-shop.tailor-shop';
const REVIEW = 'api::review.review';

/**
 * Production pipeline of a marketplace order. A shop moves an order forward one stage at a time
 * (it may skip optional stages); the customer closes it by confirming receipt.
 *
 *   awaiting_payment → awaiting_shop → accepted → cutting → sewing → finishing → quality_check
 *   → ready → out_for_delivery (delivery only) → delivered → completed (customer confirmed / auto-release)
 */
const STAGES = ['awaiting_payment', 'awaiting_shop', 'accepted', 'cutting', 'sewing', 'finishing', 'quality_check',
  'ready', 'out_for_delivery', 'delivered', 'completed'];
/** Stages a shop may set from its dashboard. */
const SHOP_STAGES = ['accepted', 'cutting', 'sewing', 'finishing', 'quality_check', 'ready', 'out_for_delivery', 'delivered'];
/** Legacy orderStatus kept in step, so the admin panel and older screens stay meaningful. */
const ORDER_STATUS_FOR = {
  awaiting_payment: 'pending_payment', awaiting_shop: 'confirmed', accepted: 'in_production', cutting: 'in_production',
  sewing: 'in_production', finishing: 'in_production', quality_check: 'in_production', ready: 'ready',
  out_for_delivery: 'shipped', delivered: 'delivered', completed: 'completed', cancelled: 'cancelled',
};

const historyEntry = (stage, by, note) => ({ stage, at: new Date().toISOString(), by, ...(note ? { note: String(note).slice(0, 500) } : {}) });

module.exports = ({ strapi }) => ({
  STAGES,
  SHOP_STAGES,

  /** Commission split for a shop, in halalas. Only the tailoring and option part is shared; VAT and shipping stay with the platform. */
  async split(shop, totalHalalas) {
    const settings = await getStoreSettings();
    const rate = shop?.commissionRate ?? settings.marketplaceCommissionRate ?? 10;
    const fee = Math.round((totalHalalas * Number(rate)) / 100);
    return { platformFee: fee, shopPayout: totalHalalas - fee, rate: Number(rate) };
  },

  /** Published, order-taking shop by documentId (default locale holds the non-localised fields). */
  async orderableShop(documentId) {
    if (typeof documentId !== 'string' || !documentId) return null;
    const shop = await strapi.documents(SHOP).findOne({ documentId, locale: 'ar', status: 'published' });
    if (!shop || shop.acceptsOnlineOrders === false || ['suspended', 'rejected'].includes(shop.moderationStatus)) return null;
    return shop;
  },

  /** Move an order to a new stage, append history and keep orderStatus in step. */
  async setStage(order, stage, by, note, extra = {}) {
    const history = Array.isArray(order.stageHistory) ? order.stageHistory : [];
    return strapi.documents(ORDER).update({
      documentId: order.documentId,
      data: { productionStage: stage, orderStatus: ORDER_STATUS_FOR[stage], stageHistory: [...history, historyEntry(stage, by, note)], ...extra },
    });
  },

  /** Called once payment is secured (online paid) or the order is confirmed (cash on delivery). */
  async onOrderConfirmed(orderDocumentId) {
    const order = await strapi.documents(ORDER).findOne({ documentId: orderDocumentId, populate: { tailorShop: true } });
    if (!order?.tailorShop || order.productionStage !== 'awaiting_payment') return;
    await this.setStage(order, 'awaiting_shop', 'system', null, {
      escrowStatus: order.paymentMethod === 'moyasar' ? 'held' : 'none',
    });
  },

  /** Shop dashboard: validate and apply a stage change. */
  async shopAdvance(order, stage, note) {
    assert(SHOP_STAGES.includes(stage), `stage must be one of ${SHOP_STAGES.join(', ')}`);
    const current = STAGES.indexOf(order.productionStage);
    const next = STAGES.indexOf(stage);
    assert(order.productionStage !== 'awaiting_payment', 'This order is not paid yet');
    assert(!['completed', 'cancelled'].includes(order.productionStage), 'This order is closed');
    // Forward only, except while an alteration is open (the shop restarts production).
    const reworking = order.amendmentStatus === 'requested' || order.amendmentStatus === 'in_progress';
    assert(next > current || (reworking && next >= STAGES.indexOf('accepted')), 'Orders can only move forward');
    assert(stage !== 'out_for_delivery' || order.deliveryMethod === 'delivery', 'This order is collected from the shop');
    const extra = {};
    if (stage === 'delivered') extra.deliveredAt = new Date();
    if (reworking) extra.amendmentStatus = stage === 'delivered' ? 'resolved' : 'in_progress';
    if (reworking && stage === 'delivered') extra.escrowStatus = order.escrowStatus === 'disputed' ? 'held' : order.escrowStatus;
    return this.setStage(order, stage, 'shop', note, extra);
  },

  /** Customer confirms the thobe fits: closes the order and releases the escrow to the shop. */
  async confirmReceipt(order, by = 'customer') {
    assert(['ready', 'out_for_delivery', 'delivered'].includes(order.productionStage), 'You can confirm once the thobe is ready or delivered');
    assert(order.amendmentStatus !== 'requested' && order.amendmentStatus !== 'in_progress', 'An alteration is still open on this order');
    const now = new Date();
    const updated = await this.setStage(order, 'completed', by, null, {
      customerConfirmedAt: by === 'customer' ? now : null,
      deliveredAt: order.deliveredAt || now,
      escrowStatus: order.escrowStatus === 'held' ? 'released' : order.escrowStatus,
      escrowReleasedAt: order.escrowStatus === 'held' ? now : null,
      ...(order.paymentMethod === 'cash_on_delivery' ? { paymentStatus: 'paid', paidAt: order.paidAt || now } : {}),
    });
    if (order.tailorShop?.documentId) await this.refreshShopStats(order.tailorShop.documentId);
    return updated;
  },

  /** Fit guarantee: the customer asks for an alteration or remake. Payment stays held until it is resolved. */
  async requestAmendment(order, notes) {
    assert(typeof notes === 'string' && notes.trim().length >= 5 && notes.length <= 1000, 'Describe what needs changing (5-1000 characters)');
    assert(['ready', 'out_for_delivery', 'delivered'].includes(order.productionStage), 'Alterations can be requested once the thobe is ready');
    assert(order.amendmentStatus !== 'requested' && order.amendmentStatus !== 'in_progress', 'An alteration is already open');
    return this.setStage(order, 'accepted', 'customer', `Alteration requested: ${notes.trim()}`, {
      amendmentStatus: 'requested',
      amendmentNotes: notes.trim(),
      escrowStatus: order.escrowStatus === 'held' ? 'disputed' : order.escrowStatus,
    });
  },

  /** Verified review: one per completed order. */
  async createReview(user, order, body) {
    assert(order.productionStage === 'completed', 'You can review the shop once the order is completed');
    assert(order.tailorShop, 'This order has no tailor shop');
    const exists = await strapi.db.query(REVIEW).count({ where: { order: { documentId: order.documentId } } });
    assert(!exists, 'You already reviewed this order');
    const rating = Number(body.rating);
    const fitRating = body.fitRating === undefined || body.fitRating === null ? null : Number(body.fitRating);
    assert(Number.isInteger(rating) && rating >= 1 && rating <= 5, 'rating must be 1-5');
    assert(fitRating === null || (Number.isInteger(fitRating) && fitRating >= 1 && fitRating <= 5), 'fitRating must be 1-5');
    assert(body.comment === undefined || body.comment === null || (typeof body.comment === 'string' && body.comment.length <= 1500), 'comment is too long');
    const name = (user.fullName || user.username || '').trim();
    const review = await strapi.documents(REVIEW).create({
      data: {
        tailorShop: order.tailorShop.documentId, order: order.documentId, customer: user.documentId,
        // First name and initial only, for privacy.
        authorName: name ? name.split(/\s+/).map((p, i) => (i === 0 ? p : `${p[0]}.`)).join(' ').slice(0, 80) : null,
        rating, fitRating, comment: body.comment?.trim() || null, isVisible: true,
      },
    });
    await this.refreshShopStats(order.tailorShop.documentId);
    return review;
  },

  /** Recompute rating, reviewCount and completedOrders on every locale/status row of a shop. */
  async refreshShopStats(shopDocumentId) {
    const reviews = await strapi.db.query(REVIEW).findMany({
      where: { tailorShop: { documentId: shopDocumentId }, isVisible: true }, select: ['rating'],
    });
    const completed = await strapi.db.query(ORDER).count({
      where: { tailorShop: { documentId: shopDocumentId }, productionStage: 'completed' },
    });
    const count = reviews.length;
    const rating = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : null;
    await strapi.db.query(SHOP).updateMany({
      where: { documentId: shopDocumentId },
      data: { rating, reviewCount: count, completedOrders: completed },
    });
  },

  /**
   * Cron: orders delivered more than escrowAutoReleaseDays ago with no open alteration are closed
   * and their payment released to the shop, so a silent customer never blocks a payout.
   */
  async autoRelease() {
    const settings = await getStoreSettings();
    const days = Number(settings.escrowAutoReleaseDays) || 7;
    const before = new Date(Date.now() - days * 86400000);
    const due = await strapi.documents(ORDER).findMany({
      filters: { productionStage: 'delivered', deliveredAt: { $lt: before }, amendmentStatus: { $notIn: ['requested', 'in_progress'] } },
      populate: { tailorShop: true }, limit: 200,
    });
    for (const order of due) {
      try {
        await this.confirmReceipt(order, 'system');
      } catch (err) {
        strapi.log.warn(`[escrow] auto-release skipped for ${order.orderNumber}: ${err.message}`);
      }
    }
    if (due.length) strapi.log.info(`[escrow] auto-released ${due.length} order(s)`);
  },

  /** Payout summary for a shop dashboard, in SAR. */
  async payoutSummary(shopDocumentId) {
    const orders = await strapi.db.query(ORDER).findMany({
      where: { tailorShop: { documentId: shopDocumentId }, productionStage: { $notIn: ['awaiting_payment', 'cancelled'] } },
      select: ['shopPayout', 'escrowStatus', 'paymentMethod', 'productionStage'],
    });
    const sum = (list) => fromHalalas(list.reduce((s, o) => s + toHalalas(o.shopPayout), 0));
    return {
      held: sum(orders.filter((o) => ['held', 'disputed'].includes(o.escrowStatus))),
      released: sum(orders.filter((o) => o.escrowStatus === 'released')),
      cashOnDelivery: sum(orders.filter((o) => o.paymentMethod === 'cash_on_delivery')),
      openOrders: orders.filter((o) => o.productionStage !== 'completed').length,
      completedOrders: orders.filter((o) => o.productionStage === 'completed').length,
    };
  },
});
