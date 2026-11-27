'use strict';

// Tailor shop portal. Every handler also checks the caller has the "tailor" role.
module.exports = {
  routes: [
    { method: 'GET', path: '/tailor/shop', handler: 'tailor-portal.getShop' },
    { method: 'PUT', path: '/tailor/shop', handler: 'tailor-portal.updateShop' },
    { method: 'GET', path: '/tailor/appointments', handler: 'tailor-portal.listAppointments' },
    { method: 'PATCH', path: '/tailor/appointments/:id', handler: 'tailor-portal.updateAppointment' },
  ],
};
