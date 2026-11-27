'use strict';

module.exports = {
  routes: [
    { method: 'POST', path: '/appointments', handler: 'appointment.request' },
    { method: 'GET', path: '/appointments/me', handler: 'appointment.mine' },
  ],
};
