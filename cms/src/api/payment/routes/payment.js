'use strict';

module.exports = {
  routes: [
    // Moyasar invoice callback_url and dashboard webhooks. Public: the payload is never trusted,
    // the invoice is re-fetched from Moyasar with the secret key before anything changes.
    { method: 'POST', path: '/payments/moyasar/webhook', handler: 'payment.moyasarWebhook', config: { auth: false } },
  ],
};
