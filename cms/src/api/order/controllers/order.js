'use strict';

const { requireUser } = require('../../../utils/auth');

const checkout = () => strapi.service('api::order.checkout');
const marketplace = () => strapi.service('api::marketplace.marketplace');

const ownOrder = async (ctx, user) => {
  const order = await strapi.documents('api::order.order').findFirst({
    filters: { orderNumber: ctx.params.orderNumber, customer: { id: user.id } },
    populate: { tailorShop: true },
  });
  if (!order) ctx.throw(404, 'Order not found');
  if (!order.tailorShop) ctx.throw(400, 'This action is only available for marketplace orders');
  return order;
};
const body = (ctx) => ctx.request.body?.data ?? ctx.request.body ?? {};

module.exports = () => ({
  /** Cart totals preview (no order is created). */
  async quote(ctx) {
    const svc = checkout();
    ctx.body = { data: svc.presentQuote(await svc.quote(ctx.request.body)) };
  },

  /** Create the order and (for online payment) a Moyasar hosted invoice. Redirect the customer to paymentUrl. */
  async checkout(ctx) {
    const user = requireUser(ctx);
    const result = await checkout().checkout(user, ctx.request.body);
    ctx.status = 201;
    ctx.body = { data: result };
  },

  async myOrders(ctx) {
    const user = requireUser(ctx);
    const page = Math.max(1, parseInt(ctx.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(ctx.query.pageSize, 10) || 10));
    const filters = { customer: { id: user.id } };
    const [orders, total] = await Promise.all([
      strapi.documents('api::order.order').findMany({
        filters, sort: ['createdAt:desc'], start: (page - 1) * pageSize, limit: pageSize,
        populate: { items: true, shippingAddress: true, tailorShop: true },
      }),
      strapi.documents('api::order.order').count({ filters }),
    ]);
    ctx.body = {
      data: orders.map((o) => checkout().toDTO(o)),
      meta: { pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } },
    };
  },

  async myOrder(ctx) {
    const user = requireUser(ctx);
    const order = await checkout().getOrderForCustomer(user, ctx.params.orderNumber);
    if (!order) return ctx.notFound('Order not found');
    ctx.body = { data: order };
  },

  /** Called by the frontend on the Moyasar success page; re-checks the invoice with Moyasar. */
  async verifyPayment(ctx) {
    const user = requireUser(ctx);
    const order = await strapi.documents('api::order.order').findFirst({
      filters: { orderNumber: ctx.params.orderNumber, customer: { id: user.id } },
    });
    if (!order) return ctx.notFound('Order not found');
    await checkout().reconcile(order);
    ctx.body = { data: await checkout().getOrderForCustomer(user, order.orderNumber) };
  },

  /** Customer confirms the thobe arrived and fits: closes the order and releases payment to the shop. */
  async confirmReceipt(ctx) {
    const user = requireUser(ctx);
    await marketplace().confirmReceipt(await ownOrder(ctx, user));
    ctx.body = { data: await checkout().getOrderForCustomer(user, ctx.params.orderNumber) };
  },

  /** Fit guarantee: ask the shop for an alteration. Payment stays held until it is fixed. */
  async requestAmendment(ctx) {
    const user = requireUser(ctx);
    await marketplace().requestAmendment(await ownOrder(ctx, user), body(ctx).notes);
    ctx.body = { data: await checkout().getOrderForCustomer(user, ctx.params.orderNumber) };
  },

  /** Verified review of the shop, once the order is completed. */
  async review(ctx) {
    const user = requireUser(ctx);
    const review = await marketplace().createReview(user, await ownOrder(ctx, user), body(ctx));
    ctx.status = 201;
    ctx.body = { data: { documentId: review.documentId, rating: review.rating } };
  },
});
