'use strict';

module.exports = {
  routes: [
    { method: 'POST', path: '/orders/quote', handler: 'order.quote' },
    { method: 'POST', path: '/orders/checkout', handler: 'order.checkout' },
    { method: 'GET', path: '/orders/me', handler: 'order.myOrders' },
    { method: 'GET', path: '/orders/me/:orderNumber', handler: 'order.myOrder' },
    { method: 'POST', path: '/orders/me/:orderNumber/verify-payment', handler: 'order.verifyPayment' },
    { method: 'POST', path: '/orders/me/:orderNumber/confirm', handler: 'order.confirmReceipt' },
    { method: 'POST', path: '/orders/me/:orderNumber/amendment', handler: 'order.requestAmendment' },
    { method: 'POST', path: '/orders/me/:orderNumber/review', handler: 'order.review' },
  ],
};
