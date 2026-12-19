'use strict';

// Tailor shop portal. Every handler also checks the caller has the "tailor" role.
module.exports = {
  routes: [
    { method: 'GET', path: '/tailor/shop', handler: 'tailor-portal.getShop' },
    { method: 'PUT', path: '/tailor/shop', handler: 'tailor-portal.updateShop' },
    { method: 'GET', path: '/tailor/appointments', handler: 'tailor-portal.listAppointments' },
    { method: 'PATCH', path: '/tailor/appointments/:id', handler: 'tailor-portal.updateAppointment' },
    { method: 'GET', path: '/tailor/orders', handler: 'tailor-portal.listOrders' },
    { method: 'PATCH', path: '/tailor/orders/:orderNumber', handler: 'tailor-portal.updateOrder' },
    { method: 'PUT', path: '/tailor/reviews/:id/reply', handler: 'tailor-portal.replyReview' },
  ],
};
