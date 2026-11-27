'use strict';

module.exports = {
  routes: [
    { method: 'GET', path: '/account/me', handler: 'account.me' },
    { method: 'PUT', path: '/account/me', handler: 'account.updateMe' },
  ],
};
