'use strict';

const crypto = require('crypto');

const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

module.exports = () => ({
  async moyasarWebhook(ctx) {
    const body = ctx.request.body || {};
    const expected = process.env.MOYASAR_WEBHOOK_SECRET;
    if (expected && body.secret_token !== undefined && !safeEqual(body.secret_token, expected)) {
      return ctx.unauthorized('Invalid webhook token');
    }

    const data = body.data && typeof body.data === 'object' ? body.data : body;
    const orderNumber = data.metadata?.order_number || body.metadata?.order_number;
    const invoiceId = data.invoice_id || body.invoice_id || (typeof body.id === 'string' && !body.type ? body.id : null);

    let order = null;
    if (typeof orderNumber === 'string') {
      order = await strapi.documents('api::order.order').findFirst({ filters: { orderNumber } });
    }
    if (!order && typeof invoiceId === 'string') {
      order = await strapi.documents('api::order.order').findFirst({ filters: { providerInvoiceId: invoiceId } });
    }

    if (order) {
      try {
        await strapi.service('api::order.checkout').reconcile(order);
      } catch (err) {
        strapi.log.error(`[payments] reconcile failed for ${order.orderNumber}: ${err.message}`);
        ctx.status = 502;
        ctx.body = { received: false };
        return;
      }
    }
    ctx.body = { received: true };
  },
});
